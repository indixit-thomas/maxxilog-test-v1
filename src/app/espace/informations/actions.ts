"use server";
import { refresh } from "next/cache";
import { getMember } from "@/lib/member";
import { q } from "@/lib/jc";

export type InfoState = { error?: string; ok?: string; at?: number } | undefined;

export async function savePrefs(_: InfoState, form: FormData): Promise<InfoState> {
  const m = await getMember();
  const mail = form.get("accept_email") === "on", sms = form.get("accept_sms") === "on";
  if (!mail && !sms) return { error: "Erreur lors de la modification des préférences de communication (minimum 1 requis).", at: Date.now() };
  await q(`update jc."user" set accept_email = $2, accept_sms = $3, updated_at = jc.now_paris() where id = $1`, [m.jcUserId, mail, sms]);
  refresh();
  return { ok: "La modification des préférences de communication est prise en compte.", at: Date.now() };
}

export async function saveDelegation(_: InfoState, form: FormData): Promise<InfoState> {
  const m = await getMember();
  const isSub = form.get("is_substitute") === "on";
  const emails = String(form.get("substitute") ?? "").split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  const bad = emails.find((e) => !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e));
  if (bad) return { error: `Format de l'e-mail incorrect (${bad}).`, at: Date.now() };
  await q(`update jc."user" set is_substitute = $2, substitute = $3, updated_at = jc.now_paris() where id = $1`,
    [m.jcUserId, isSub, emails.length ? emails.join("\n") : null]);
  refresh();
  return { ok: "La modification des délégations est prise en compte.", at: Date.now() };
}
