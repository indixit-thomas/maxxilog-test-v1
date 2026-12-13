"use server";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { q } from "./jc";
import { createToken, findToken, markUsed, RESET_HOURS } from "./tokens";
import { appUrl, sendMessage } from "./messaging";
import { passwordReset } from "./mail-templates";
import { createSession } from "./session";

export type PwState = { error?: string; ok?: string } | undefined;
const GENERIC = "Si un compte actif correspond à cette adresse, un e-mail avec un lien vient de lui être envoyé. Pensez à vérifier vos courriers indésirables.";

export async function requestReset(_: PwState, form: FormData): Promise<PwState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: "Adresse e-mail invalide." };
  const [u] = await q<{ id: number; nom: string; prenom: string | null; civilite: string | null; jc_user_id: number | null }>(
    `select id, nom, prenom, civilite, jc_user_id from public.users where lower(email) = $1 and actif`, [email]);
  if (u) {
    const [{ n }] = await q<{ n: number }>(
      `select count(*)::int n from public.login_tokens where user_id = $1 and purpose = 'reset' and created_at > now() - interval '1 hour'`, [u.id]);
    if (n < 3) {
      const token = await createToken(u.id, "reset");
      const m = passwordReset({ person: { civility: u.civilite, name: u.nom, surnames: u.prenom }, link: `${appUrl()}/reinitialiser/${token}`, hours: RESET_HOURS });
      await sendMessage({ email, subject: m.subject, html: m.html, userId: u.jc_user_id });
    }
  }
  return { ok: GENERIC };
}

export async function resetPassword(token: string, _: PwState, form: FormData): Promise<PwState> {
  const p1 = String(form.get("password") ?? ""), p2 = String(form.get("confirm") ?? "");
  if (p1.length < 12 || !/[a-z]/.test(p1) || !/[A-Z]/.test(p1) || !/\d/.test(p1))
    return { error: "Le mot de passe doit faire au moins 12 caractères, avec une majuscule, une minuscule et un chiffre." };
  if (p1 !== p2) return { error: "Les deux mots de passe ne correspondent pas." };
  const t = await findToken(token, "password");
  if (!t) return { error: "Ce lien n'est plus valable. Faites une nouvelle demande." };
  await markUsed(t.id);
  await q(`update public.users set password_hash = $2, doit_changer_mdp = false, last_login_at = now() where id = $1`, [t.user_id, await bcrypt.hash(p1, 12)]);
  // les autres liens de réinitialisation de ce compte ne servent plus
  await q(`update public.login_tokens set used_at = now() where user_id = $1 and purpose in ('reset', 'welcome') and used_at is null`, [t.user_id]);
  const [u] = await q<{ role: "admin" | "adherent" }>(`select role from public.users where id = $1`, [t.user_id]);
  await createSession(t.user_id, u.role);
  redirect(u.role === "adherent" ? "/espace" : "/");
}
