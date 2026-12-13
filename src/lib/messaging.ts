import "server-only";
import { q } from "./jc";

/**
 * Envoi des e-mails et SMS.
 *
 * MESSAGES_MODE :
 *  - "simulation" (par défaut) : rien ne part, chaque message est seulement enregistré dans le journal ;
 *  - "test" : tout part, mais vers MESSAGES_TEST_EMAIL / MESSAGES_TEST_PHONE (les adresses de l'historique sont fictives) ;
 *  - "reel" : envoi aux vrais destinataires.
 * Fournisseur : Brevo (BREVO_API_KEY), pour les e-mails et les SMS.
 */
type Mode = "simulation" | "test" | "reel";

export function messagingConfig() {
  const raw = (process.env.MESSAGES_MODE ?? "").toLowerCase();
  const mode: Mode = raw === "reel" || raw === "test" ? raw : "simulation";
  return {
    mode, brevo: Boolean(process.env.BREVO_API_KEY),
    testEmail: process.env.MESSAGES_TEST_EMAIL || null,
    testPhone: process.env.MESSAGES_TEST_PHONE || null,
    from: process.env.MAIL_FROM || "Maxxilog <no-reply@maxxilog.fr>",
    smsSender: (process.env.SMS_SENDER || "JOUECLUB").slice(0, 11),
  };
}

export function appUrl() {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return "http://localhost:3100";
}

/** Numéro au format international sans « + » (06 12 34 56 78 → 33612345678). */
function normalizePhone(p: string | null | undefined) {
  if (!p) return null;
  let d = p.replace(/[^\d+]/g, "");
  if (d.startsWith("+")) d = d.slice(1);
  else if (d.startsWith("00")) d = d.slice(2);
  else if (/^0[67]\d{8}$/.test(d)) d = "33" + d.slice(1);
  return /^\d{10,15}$/.test(d) ? d : null;
}
const isMobile = (p: string) => /^33[67]\d{8}$/.test(p) || !p.startsWith("33");

function parseFrom(from: string) {
  const m = from.match(/^\s*(.*?)\s*<(.+)>\s*$/);
  return m ? { name: m[1] || undefined, email: m[2] } : { email: from.trim() };
}

async function brevo(path: string, body: object) {
  const key = process.env.BREVO_API_KEY;
  if (!key) throw new Error("Brevo n'est pas configuré (BREVO_API_KEY)");
  const r = await fetch(`https://api.brevo.com/v3/${path}`, {
    method: "POST",
    headers: { "api-key": key, "Content-Type": "application/json", accept: "application/json" },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`Brevo ${r.status} : ${(await r.text()).slice(0, 200)}`);
}

export type Attachment = { name: string; content: Buffer };
const providerEmail = (to: string[], cc: string[], subject: string, html: string, files: Attachment[] = []) =>
  brevo("smtp/email", { sender: parseFrom(messagingConfig().from), to: to.map((email) => ({ email })),
    ...(cc.length ? { cc: cc.map((email) => ({ email })) } : {}), subject, htmlContent: html,
    ...(files.length ? { attachment: files.map((f) => ({ name: f.name, content: f.content.toString("base64") })) } : {}) });

/** « a@x.fr, b@y.fr » ou ["a@x.fr"] → liste d'adresses valides. */
export function emailList(v: string | null | undefined) {
  return [...new Set(String(v ?? "").replace(/[[\]"]/g, " ").split(/[\s,;]+/).map((x) => x.trim()).filter((x) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x)))];
}

const providerSms = (to: string, content: string) =>
  brevo("transactionalSMS/sms", { sender: messagingConfig().smsSender, recipient: to, content, type: "transactional" });

export type Outgoing = {
  email?: string | null;
  /** copies (suppléants) */
  cc?: string[];
  phone?: string | null;
  subject: string;
  html?: string;
  /** pièces jointes de l'e-mail (ex. récapitulatif PDF) */
  attachments?: Attachment[];
  sms?: string;
  userId?: number | null;
  operationId?: number | null;
  orderId?: number | null;
  /** clé unique : si elle a déjà servi, le message n'est pas renvoyé */
  dedupKey?: string;
};
export type SendResult = { email: "envoye" | "simule" | "erreur" | "ignore"; sms: "envoye" | "simule" | "erreur" | "ignore"; error?: string };

/** Envoie un e-mail et/ou un SMS, et l'enregistre dans le journal (jc.sender_log). Ne lève jamais d'exception. */
export async function sendMessage(m: Outgoing): Promise<SendResult> {
  const cfg = messagingConfig();
  const res: SendResult = { email: "ignore", sms: "ignore" };
  if (m.dedupKey) {
    const ins = await q(`insert into public.message_dedup (key) values ($1) on conflict do nothing returning key`, [m.dedupKey]);
    if (!ins.length) return res;
  }
  const errors: string[] = [];
  const realTo = m.html ? emailList(m.email) : [];
  const realEmail = realTo.join(", ") || null;
  const realCc = realTo.length ? emailList((m.cc ?? []).join(",")).filter((x) => !realTo.includes(x)) : [];
  const realPhone = m.sms ? normalizePhone(m.phone) : null;
  const toEmail = cfg.mode === "test" ? (realEmail ? cfg.testEmail : null) : realEmail;
  const testPhone = normalizePhone(cfg.testPhone);
  const toPhone = cfg.mode === "test" ? (realPhone ? testPhone : null) : realPhone && isMobile(realPhone) ? realPhone : null;
  const subject = cfg.mode === "test" ? `[TEST → ${realEmail ?? realPhone}] ${m.subject}` : m.subject;

  if (toEmail && m.html) {
    if (cfg.mode === "simulation") res.email = "simule";
    else {
      try { await providerEmail(cfg.mode === "test" ? [toEmail] : realTo, cfg.mode === "test" ? [] : realCc, subject, m.html, m.attachments); res.email = "envoye"; }
      catch (e) { res.email = "erreur"; errors.push(String((e as Error).message)); }
    }
  } else if (realEmail && cfg.mode === "test") { res.email = "erreur"; errors.push("MESSAGES_TEST_EMAIL n'est pas renseignée"); }
  if (toPhone && m.sms) {
    if (cfg.mode === "simulation") res.sms = "simule";
    else {
      try { await providerSms(toPhone, m.sms); res.sms = "envoye"; }
      catch (e) { res.sms = "erreur"; errors.push(String((e as Error).message)); }
    }
  } else if (realPhone && cfg.mode === "test") { res.sms = "erreur"; errors.push("MESSAGES_TEST_PHONE n'est pas renseigné"); }

  if (res.email === "ignore" && res.sms === "ignore") return res;
  res.error = errors.join(" · ") || undefined;
  const ok = !errors.length;
  const content = JSON.stringify({
    ...(m.html && res.email !== "ignore" ? { email: m.html } : {}),
    ...(m.sms && res.sms !== "ignore" ? { sms: m.sms } : {}),
    mode: cfg.mode, canaux: { email: res.email, sms: res.sms }, ...(realCc.length && res.email !== "ignore" ? { copie: realCc.join(", ") } : {}),
    ...(m.attachments?.length && res.email !== "ignore" ? { pieces_jointes: m.attachments.map((f) => f.name) } : {}),
    ...(cfg.mode === "test" ? { redirige_vers: [toEmail, toPhone].filter(Boolean).join(", ") } : {}),
    ...(res.error ? { erreur: res.error } : {}),
  });
  try {
    await q(
      `insert into jc.sender_log (operation_id, orders_id, user_id, type_communication, succes, content, date_send, sended_to, subject, created_at, updated_at)
       values ($1, $2, $3, $4, $5, $6, jc.now_paris(), $7, $8, jc.now_paris(), jc.now_paris())`,
      [m.operationId ?? null, m.orderId ?? null, m.userId ?? null, ok ? 1 : 0, ok, content,
       [realEmail, realPhone].filter(Boolean).join(", ").slice(0, 255), m.subject.slice(0, 255)]);
  } catch (e) {
    console.error("Journal des envois :", e);
  }
  return res;
}

/** Résumé lisible d'une série d'envois. */
export function summarize(results: SendResult[]) {
  const c = (k: "email" | "sms", v: SendResult["email"]) => results.filter((r) => r[k] === v).length;
  const parts = [] as string[];
  const mode = messagingConfig().mode;
  const em = c("email", "envoye") + c("email", "simule"), sm = c("sms", "envoye") + c("sms", "simule");
  const n = em + sm, pl = n > 1 ? "s" : "";
  if (!n) parts.push("aucun message envoyé");
  else parts.push(`${em} e-mail${em > 1 ? "s" : ""}${sm ? ` et ${sm} SMS` : ""} ${mode === "simulation" ? `simulé${pl} (mode simulation : rien n'est parti)` : mode === "test" ? `envoyé${pl} vers les adresses de test` : `envoyé${pl}`}`);
  const err = c("email", "erreur") + c("sms", "erreur");
  if (err) parts.push(`${err} en erreur (voir le journal)`);
  const none = results.filter((r) => r.email === "ignore" && r.sms === "ignore").length;
  if (none) parts.push(`${none} destinataire${none > 1 ? "s" : ""} ignoré${none > 1 ? "s" : ""} (sans adresse utilisable, ou message déjà envoyé)`);
  return parts.join(" · ");
}
