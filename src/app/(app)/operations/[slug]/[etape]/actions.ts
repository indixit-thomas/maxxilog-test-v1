"use server";
import { getPackRow, lateMembers, packMembers, sendAnnouncement, sendStepReminder, type Step } from "@/lib/campaign-messages";
import { summarize } from "@/lib/messaging";
import { refresh } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/jc";

/** Actions groupées de l'étape 1 sur les commandes des adhérents d'une campagne. */
export async function applyGroupAction(packId: number, userIds: number[], action: string): Promise<string | undefined> {
  await requireAdmin();
  const ids = userIds.filter(Number.isInteger);
  if (!Number.isInteger(packId) || !ids.length) return;
  if (action.startsWith("relance-") || action === "annonce") {
    const pack = await getPackRow(packId);
    if (!pack) return "Campagne introuvable.";
    const members = (await packMembers(packId)).filter((m) => ids.includes(m.user_id));
    if (action === "annonce") return `Annonce de la campagne : ${summarize(await sendAnnouncement(packId, ids))}`;
    const step = action.slice(8) as Step;
    if (!["commande", "livraison", "facturation"].includes(step)) throw new Error("Action inconnue");
    const late = lateMembers(members, step);
    const skipped = members.length - late.length;
    const res = await sendStepReminder(pack, step, late);
    return `Relance ${step} : ${summarize(res)}${skipped ? ` · ${skipped} adhérent${skipped > 1 ? "s" : ""} ignoré${skipped > 1 ? "s" : ""} (étape déjà faite ou refus)` : ""}`;
  }
  if (action === "refus") {
    // « Pas de commande » sur toute la campagne : on crée la commande si l'adhérent n'en a pas encore.
    await q(`update jc.order_pack set no_order_all = true, is_draft = false, updated_at = now() where pack_id = $1 and user_id = any($2::bigint[])`, [packId, ids]);
    await q(`insert into jc.order_pack (pack_id, user_id, is_draft, no_order_all, cadenced_deliveries_refuse, type_pack, amount_repiquage, amount_options, created_at, updated_at)
             select $1, u, false, true, false, 3, 0, 0, now(), now() from unnest($2::bigint[]) u
              where not exists (select 1 from jc.order_pack o where o.pack_id = $1 and o.user_id = u)`, [packId, ids]);
  } else if (action === "rouvrir") {
    await q(`update jc.order_pack set no_order_all = false, is_draft = true, updated_at = now() where pack_id = $1 and user_id = any($2::bigint[])`, [packId, ids]);
  } else throw new Error("Action inconnue");
  refresh();
  return action === "refus" ? `${ids.length} adhérent(s) passé(s) en « Refus ».` : `${ids.length} commande(s) rouverte(s).`;
}
