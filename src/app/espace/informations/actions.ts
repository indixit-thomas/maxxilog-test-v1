"use server";
import { refresh } from "next/cache";
import { getMember } from "@/lib/member";
import { q } from "@/lib/jc";

export type PrefState = { error?: string; ok?: string } | undefined;

export async function savePrefs(_: PrefState, form: FormData): Promise<PrefState> {
  const m = await getMember();
  const mail = form.get("accept_email") === "on", sms = form.get("accept_sms") === "on";
  if (!mail && !sms) return { error: "Choisissez au moins un moyen de communication (mail ou SMS)." };
  const isSub = form.get("is_substitute") === "on";
  const emails = String(form.get("substitute") ?? "").split(/[\s,;]+/).filter(Boolean);
  if (emails.some((e) => !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e))) return { error: "Une adresse de délégation n'est pas valide." };
  await q(`update jc."user" set accept_email = $2, accept_sms = $3, is_substitute = $4, substitute = $5, updated_at = jc.now_paris() where id = $1`,
    [m.jcUserId, mail, sms, isSub, isSub ? emails.join("\n") : null]);
  refresh();
  return { ok: "Vos préférences sont enregistrées." };
}
