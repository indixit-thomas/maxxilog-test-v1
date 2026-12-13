import "server-only";
import { q } from "./jc";
import { appUrl, sendMessage, type SendResult } from "./messaging";
import { accountCreated } from "./mail-templates";
import { createToken, ensureMemberAccount, WELCOME_DAYS } from "./tokens";

export type InviteResult = { jcUserId: number; ok: boolean; msg: string };

/** E-mail de premier accès : crée le compte si besoin (identifiant = e-mail de l'adhérent) et envoie un lien pour choisir le mot de passe. */
export async function inviteMember(jcUserId: number): Promise<InviteResult> {
  const uid = await ensureMemberAccount(jcUserId);
  if (!uid) return { jcUserId, ok: false, msg: "adresse e-mail absente ou invalide, déjà utilisée par un autre compte, ou accès désactivé" };
  const [u] = await q<{ email: string; civilite: string | null; nom: string; prenom: string | null; civility: string | null }>(
    `select pu.email, pu.civilite, pu.nom, pu.prenom, c.short_label civility from public.users pu
       left join jc."user" ju on ju.id = pu.jc_user_id left join jc.civility c on c.id = ju.civility_id where pu.id = $1`, [uid]);
  // les liens de premier accès précédents ne servent plus
  await q(`update public.login_tokens set used_at = now() where user_id = $1 and purpose = 'welcome' and used_at is null`, [uid]);
  const token = await createToken(uid, "welcome");
  const m = accountCreated({ person: { civility: u.civility ?? u.civilite, name: u.nom, surnames: u.prenom }, login: u.email,
    link: `${appUrl()}/reinitialiser/${token}`, loginUrl: `${appUrl()}/connexion`, days: WELCOME_DAYS });
  const r: SendResult = await sendMessage({ email: u.email, subject: m.subject, html: m.html, userId: jcUserId });
  if (r.email === "erreur") return { jcUserId, ok: false, msg: r.error ?? "échec de l'envoi" };
  await q(`update public.users set invited_at = now() where id = $1`, [uid]);
  return { jcUserId, ok: true, msg: r.email === "simule" ? "simulé" : "envoyé" };
}

/** Adhérents actifs qui ne se sont encore jamais connectés (cible de l'envoi groupé). */
export async function membersToInvite() {
  return q<{ id: number }>(
    `select ju.id from jc."user" ju left join public.users pu on pu.jc_user_id = ju.id and pu.role = 'adherent'
      where ju.is_active and ju.roles like '%ROLE_MEMBER%' and (pu.id is null or (pu.last_login_at is null and pu.actif))
      order by ju.id`);
}
