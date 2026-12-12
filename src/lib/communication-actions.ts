"use server";
import { refresh } from "next/cache";
import { requireAdmin } from "./auth";
import { q } from "./jc";
import { sanitizeHtml } from "./html";
import { appUrl, messagingConfig, sendMessage, summarize, type SendResult } from "./messaging";
import { freeMessage, layout } from "./mail-templates";
import { getPackRow, lateMembers, packMembers, parseDays, runDailyReminders, sendAnnouncement, sendStepReminder, type Step } from "./campaign-messages";
import { memberLoginLink } from "./tokens";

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
  if (target !== "tous") members = lateMembers(members, target as Step);
  if (!members.length) return { error: "Aucun adhérent ne correspond à cette cible.", at: Date.now() };

  let results: SendResult[];
  if (kind === "annonce") results = await sendAnnouncement(packId, members.map((m) => m.user_id));
  else if (kind === "relance") {
    if (target === "tous") return { error: "Pour une relance, choisissez une cible (commande, livraison ou facturation).", at: Date.now() };
    results = await sendStepReminder(pack, target as Step, members);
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
      results.push(await sendMessage({ email: m.contact.email, phone: sms ? m.contact.sms : null, subject: msg.subject, html: msg.html, sms: sms || undefined, userId: m.user_id }));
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
  if (!days.length) return { error: "Indiquez au moins un jour (par exemple 10, 5, 1)." };
  await q(`insert into public.reminder_settings (pack_id, enabled, days, sms, updated_at) values ($1, $2, $3, $4, now())
           on conflict (pack_id) do update set enabled = excluded.enabled, days = excluded.days, sms = excluded.sms, updated_at = now()`,
    [packId, form.get("actif") === "on", days.join(","), form.get("sms") === "on"]);
  refresh();
  return { ok: "Réglage enregistré.", at: Date.now() };
}

export async function runRemindersNow(): Promise<string> {
  await requireAdmin();
  const r = await runDailyReminders();
  refresh();
  return r.log.length ? `${r.log.join(" · ")} — ${summarize(r.results)}.` : "Aucune relance n'est prévue aujourd'hui (ou elles ont déjà été envoyées).";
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
