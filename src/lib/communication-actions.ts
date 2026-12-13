"use server";
import { refresh } from "next/cache";
import { requireAdmin } from "./auth";
import { q } from "./jc";
import { sanitizeHtml } from "./html";
import { appUrl, messagingConfig, sendMessage, summarize, type SendResult } from "./messaging";
import { freeMessage, layout } from "./mail-templates";
import { autoChannel, getPackRow, packMembers, recipients, sendAnnouncement, stepPath, substitutes } from "./campaign-messages";
import { getOperations } from "./commande";
import { packReminder } from "./mail-templates";
import { type AlertType, isLate, parseDays, runDailyReminders } from "./relances";
import { memberLoginLink } from "./tokens";

const ETAPE: Record<number, string> = { 17: "etape-1", 18: "etape-2", 19: "etape-3", 20: "etape-4" };

export type CommState = { error?: string; ok?: string; at?: number } | undefined;

export async function sendBulk(_: CommState, form: FormData): Promise<CommState> {
  await requireAdmin();
  const packId = Number(form.get("pack"));
  const target = String(form.get("cible") ?? "tous");
  const kind = String(form.get("type") ?? "libre");
  const pack = await getPackRow(packId);
  if (!pack) return { error: "Choisissez une campagne.", at: Date.now() };
  let members = await packMembers(packId);
  if (!members.length) return { error: "Cette campagne n'a pas encore d'opération ou d'adhérent ciblé.", at: Date.now() };
  const type = Number(target) as Exclude<AlertType, 16>;
  if (target !== "tous") members = members.filter((m) => isLate(m, type));
  if (!members.length) return { error: "Aucun adhérent ne correspond à cette cible.", at: Date.now() };

  let results: SendResult[] = [];
  const cc = await substitutes(members.map((m) => m.user_id));
  if (kind === "annonce") results = await sendAnnouncement(packId, members.map((m) => m.user_id));
  else if (kind === "relance") {
    if (target === "tous") return { error: "Pour une relance, choisissez une cible (commande, livraison, facturation ou devis).", at: Date.now() };
    const ops = (await getOperations(packId)).map((o) => o.name);
    const deadline = { 17: pack.order_deadline, 18: pack.delivery_deadline, 19: pack.billing_deadline, 20: pack.cadenced_deliveries_deadline }[type];
    for (const m of members) {
      const link = await memberLoginLink(m.user_id, stepPath(pack.slug, ETAPE[type]));
      const daysLeft = deadline ? Math.max(Math.round((Date.parse(deadline) - Date.now()) / 86400000), 0) : 0;
      const msg = packReminder({ type, person: m, pack: pack.name, ops, daysLeft, link });
      results.push(await sendMessage({ ...recipients(m, autoChannel(m)), cc: cc.get(m.user_id), ...msg, userId: m.user_id, orderId: m.order?.id }));
    }
  } else {
    const subject = String(form.get("objet") ?? "").trim();
    const body = sanitizeHtml(String(form.get("message") ?? ""));
    const sms = String(form.get("sms") ?? "").trim();
    if (!subject || body.replace(/<[^>]+>/g, "").trim().length < 3) return { error: "L'objet et le message sont obligatoires.", at: Date.now() };
    if (sms.length > 300) return { error: "Le SMS est trop long (300 caractères maximum).", at: Date.now() };
    results = [];
    for (const m of members) {
      const link = form.get("lien") ? await memberLoginLink(m.user_id, `/espace/campagnes/${pack.slug}/etape-1`) : undefined;
      const msg = freeMessage({ subject, bodyHtml: body, link });
      results.push(await sendMessage({ email: m.contact.email, cc: cc.get(m.user_id), phone: sms ? m.contact.sms : null, subject: msg.subject, html: msg.html, sms: sms || undefined, userId: m.user_id }));
    }
  }
  refresh();
  return { ok: `${members.length} adhérent(s) ciblé(s) : ${summarize(results)}.`, at: Date.now() };
}

export async function saveReminderSetting(_: CommState, form: FormData): Promise<CommState> {
  await requireAdmin();
  const packId = Number(form.get("pack"));
  if (!(await getPackRow(packId))) return { error: "Campagne introuvable." };
  const days = parseDays(String(form.get("jours") ?? ""));
  if (!days.length) return { error: "Indiquez au moins un jour (par exemple 15, 10, 5)." };
  await q(`insert into public.reminder_settings (pack_id, enabled, days, updated_at) values ($1, $2, $3, now())
           on conflict (pack_id) do update set enabled = excluded.enabled, days = excluded.days, updated_at = now()`,
    [packId, form.get("actif") === "on", days.join(",")]);
  refresh();
  return { ok: "Réglage enregistré.", at: Date.now() };
}

export async function runRemindersNow(): Promise<string> {
  await requireAdmin();
  const r = await runDailyReminders();
  refresh();
  return r.log.length ? `${r.log.join(" · ")} — ${summarize(r.results)}.` : "Rien à préparer ni à envoyer pour l'instant (les relances préparées attendent peut-être votre autorisation).";
}

/** Gestion des relances : autoriser, retirer l'autorisation ou supprimer des lignes de la file. */
export async function manageAlerts(ids: number[], action: "autoriser" | "retirer" | "supprimer"): Promise<string> {
  await requireAdmin();
  const list = ids.filter(Number.isInteger);
  if (!list.length) return "Aucune relance sélectionnée.";
  const r = action === "supprimer"
    ? await q(`delete from jc.alert_stack where id = any($1::bigint[]) returning id`, [list])
    : await q(`update jc.alert_stack set is_allowed = $2, updated_at = jc.now_paris() where id = any($1::bigint[]) returning id`, [list, action === "autoriser"]);
  refresh();
  const n = r.length;
  return action === "supprimer" ? `${n} relance${n > 1 ? "s ont été supprimées" : " a été supprimée"}.`
    : action === "autoriser" ? `${n} relance${n > 1 ? "s ont été approuvées" : " a été approuvée"}.` : `${n} relance${n > 1 ? "s ne sont plus autorisées" : " n'est plus autorisée"}.`;
}

export async function sendTestMessage(_: CommState, form: FormData): Promise<CommState> {
  await requireAdmin();
  const email = String(form.get("email") ?? "").trim();
  const phone = String(form.get("phone") ?? "").trim();
  if (!email && !phone) return { error: "Indiquez une adresse e-mail et/ou un numéro de portable." };
  const cfg = messagingConfig();
  const r = await sendMessage({
    email: email || null, phone: phone || null, subject: "Maxxilog / Message de test",
    html: email ? layout(`<p>Bonjour,</p><p>Ceci est un message de test envoyé depuis la plateforme de commandes Maxxilog (${appUrl()}).</p><p>Mode d'envoi : <strong>${cfg.mode}</strong>.</p>`) : undefined,
    sms: phone ? "Maxxilog : message de test de la plateforme de commandes." : undefined,
  });
  refresh();
  if (r.error) return { error: `Échec : ${r.error}` };
  return { ok: summarize([r]) + "." };
}
