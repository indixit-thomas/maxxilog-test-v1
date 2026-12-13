"use server";
import { getPackRow, packMembers, sendAnnouncement, sendOrderRecap } from "@/lib/campaign-messages";
import { COM_LABEL, TOPIC, firstLateType, queue } from "@/lib/relances";
import { today } from "@/lib/jc";
import { summarize } from "@/lib/messaging";
import { refresh } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/jc";

/** Actions groupées de l'étape 1 sur les commandes des adhérents d'une campagne. */
export async function applyGroupAction(packId: number, userIds: number[], action: string, text = ""): Promise<string | undefined> {
  await requireAdmin();
  const ids = userIds.filter(Number.isInteger);
  if (!Number.isInteger(packId) || !ids.length) return;
  if (action.startsWith("relance-") || action === "annonce") {
    const pack = await getPackRow(packId);
    if (!pack) return "Campagne introuvable.";
    const members = (await packMembers(packId)).filter((m) => ids.includes(m.user_id));
    if (action === "annonce") return `Annonce de la campagne : ${summarize(await sendAnnouncement(packId, ids))}`;
    // Relance manuelle (comme l'original) : ajoutée à la file, à autoriser dans Communication → Gestion des relances
    const com = Number(action.slice(8));
    if (![1, 2, 3].includes(com)) throw new Error("Action inconnue");
    if (text.length > 500) return "Le texte complémentaire est trop long (500 caractères maximum).";
    const day = today();
    const deadlines: Record<number, string | null> = { 17: pack.order_deadline, 18: pack.delivery_deadline, 19: pack.billing_deadline, 20: pack.cadenced_deliveries_deadline };
    const lines: string[] = [];
    let skipped = 0;
    for (const m of members) {
      const type = firstLateType(m);
      if (!type) { skipped++; continue; }
      const dl = deadlines[type];
      const nbDays = dl ? Math.max(Math.round((Date.parse(dl) - Date.parse(day)) / 86400000), 0) : 0;
      const n = await queue({ packId, type, nbDays, date: day, allowed: false, text, users: [{ id: m.user_id, com }] });
      if (n) lines.push(`Relance ajoutée pour ${[m.civility, m.name, m.surnames].filter(Boolean).join(" ")} au sujet de la ${TOPIC[type]}.`);
      else skipped++;
    }
    refresh();
    return [...lines, lines.length ? `${COM_LABEL[com]} : à autoriser dans Communication → Gestion des relances.` : "",
      skipped ? `${skipped} adhérent${skipped > 1 ? "s" : ""} ignoré${skipped > 1 ? "s" : ""} (commande terminée, refus, ou relance déjà en attente).` : ""].filter(Boolean).join("\n");
  }
  if (action === "refus") {
    // « Pas de commande » sur toute la campagne : on crée la commande si l'adhérent n'en a pas encore.
    await q(`update jc.order_pack set no_order_all = true, is_draft = false, updated_at = jc.now_paris() where pack_id = $1 and user_id = any($2::bigint[])`, [packId, ids]);
    await q(`insert into jc.order_pack (pack_id, user_id, is_draft, no_order_all, cadenced_deliveries_refuse, type_pack, amount_repiquage, amount_options, created_at, updated_at)
             select $1, u, false, true, false, 3, 0, 0, jc.now_paris(), jc.now_paris() from unnest($2::bigint[]) u
              where not exists (select 1 from jc.order_pack o where o.pack_id = $1 and o.user_id = u)`, [packId, ids]);
  } else if (action === "rouvrir") {
    await q(`update jc.order_pack set no_order_all = false, is_draft = true, updated_at = jc.now_paris() where pack_id = $1 and user_id = any($2::bigint[])`, [packId, ids]);
  } else throw new Error("Action inconnue");
  refresh();
  return action === "refus" ? `${ids.length} adhérent(s) passé(s) en « Refus ».` : `${ids.length} commande(s) rouverte(s).`;
}

/** Renvoie à l'adhérent l'e-mail « Récapitulatif Campagne » avec le PDF joint (bouton de l'étape 6, comme l'outil d'origine). */
export async function sendRecapMail(packSlug: string, userId: number): Promise<string> {
  await requireAdmin();
  if (!Number.isInteger(userId)) return "Adhérent inconnu.";
  const r = await sendOrderRecap(userId, packSlug);
  if (!r) return "Pas de récapitulatif à envoyer : la commande n'est pas terminée.";
  if (r.email === "ignore" && r.sms === "ignore") return "Aucun envoi : l'adhérent n'accepte ni les e-mails ni les SMS.";
  return r.error ? `Échec de l'envoi : ${r.error}` : `Récapitulatif envoyé (${summarize([r])}).`;
}
