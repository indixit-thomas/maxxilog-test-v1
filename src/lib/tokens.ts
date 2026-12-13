import "server-only";
import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { q } from "./jc";
import { appUrl } from "./messaging";

const sha = (t: string) => createHash("sha256").update(t).digest("hex");
// Comme l'original (MAGIC_LINK_VALIDITY=1) : un lien de connexion vaut 1 jour.
const LOGIN_DAYS = 1;
export const RESET_HOURS = 2;

/** Crée un jeton (on ne garde que son empreinte) et renvoie sa valeur en clair. */
export async function createToken(userId: number, purpose: "login" | "reset") {
  const token = randomBytes(32).toString("base64url");
  const ttl = purpose === "login" ? `${LOGIN_DAYS} days` : `${RESET_HOURS} hours`;
  await q(`insert into public.login_tokens (token_hash, user_id, purpose, expires_at) values ($1, $2, $3, now() + $4::interval)`,
    [sha(token), userId, purpose, ttl]);
  return token;
}

/** Jeton valide : non expiré, et non utilisé s'il s'agit d'une réinitialisation. */
export async function findToken(token: string, purpose: "login" | "reset") {
  if (!/^[\w-]{40,60}$/.test(token)) return null;
  const [t] = await q<{ id: number; user_id: number }>(
    `select t.id, t.user_id from public.login_tokens t join public.users u on u.id = t.user_id
      where t.token_hash = $1 and t.purpose = $2 and t.expires_at > now() and u.actif
        and ($2 = 'login' or t.used_at is null)`, [sha(token), purpose]);
  return t ?? null;
}

export async function markUsed(id: number) {
  await q(`update public.login_tokens set used_at = coalesce(used_at, now()) where id = $1`, [id]);
}

/** Compte de connexion d'un adhérent d'origine : créé à la volée (sans mot de passe utilisable) s'il n'existe pas. */
async function ensureMemberAccount(jcUserId: number): Promise<number | null> {
  const [u] = await q<{ id: number; actif: boolean }>(`select id, actif from public.users where jc_user_id = $1 and role = 'adherent'`, [jcUserId]);
  if (u) return u.actif ? u.id : null;
  const [m] = await q<{ email: string | null; name: string; surnames: string | null }>(
    `select coalesce(nullif(trim(email), ''), nullif(trim(preferred_email), '')) email, name, surnames from jc."user"
      where id = $1 and is_active and roles like '%ROLE_MEMBER%'`, [jcUserId]);
  const email = m?.email?.toLowerCase();
  if (!m || !email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return null;
  const [taken] = await q(`select 1 from public.users where lower(email) = $1`, [email]);
  if (taken) return null;
  const hash = await bcrypt.hash(randomBytes(24).toString("base64url"), 10);
  const [n] = await q<{ id: number }>(
    `insert into public.users (email, password_hash, nom, prenom, role, jc_user_id, actif, doit_changer_mdp)
     values ($1, $2, $3, $4, 'adherent', $5, true, false) returning id`, [email, hash, m.name, m.surnames, jcUserId]);
  return n.id;
}

/** Lien de connexion directe pour un adhérent, vers une page de son espace. */
export async function memberLoginLink(jcUserId: number, next = "/espace") {
  const uid = await ensureMemberAccount(jcUserId);
  if (!uid) return `${appUrl()}/connexion`;
  const token = await createToken(uid, "login");
  return `${appUrl()}/connexion/lien/${token}?suite=${encodeURIComponent(next)}`;
}
