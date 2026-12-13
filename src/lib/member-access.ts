"use server";
import bcrypt from "bcryptjs";
import { refresh } from "next/cache";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "./auth";
import { q } from "./jc";
import { inviteMember, membersToInvite } from "./invitations";

export type AccessState = { error?: string; ok?: string } | undefined;

function tempPassword() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  const p = Array.from(crypto.getRandomValues(new Uint8Array(11)), (b) => chars[b % chars.length]).join("");
  return p + "Aa7"; // majuscule, minuscule et chiffre garantis
}

/** Crée le compte de connexion d'un adhérent (ou réinitialise son mot de passe s'il existe déjà). */
export async function grantMemberAccess(jcUserId: number, _: AccessState): Promise<AccessState> {
  await requireAdmin();
  const [m] = await q<{ email: string | null; name: string; surnames: string }>(
    `select email, name, surnames from jc."user" where id = $1 and roles like '%ROLE_MEMBER%' and is_active`, [jcUserId]);
  if (!m) return { error: "Adhérent introuvable ou inactif." };
  const email = (m.email ?? "").trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: "Renseignez d'abord une adresse e-mail valide pour cet adhérent (elle sert d'identifiant)." };
  const pwd = tempPassword();
  const hash = await bcrypt.hash(pwd, 12);
  const [existing] = await db.select().from(schema.users).where(eq(schema.users.jcUserId, jcUserId));
  if (existing) {
    const [clash] = await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.email, email));
    if (clash && clash.id !== existing.id) return { error: `L'adresse ${email} est déjà utilisée par un autre compte.` };
    await db.update(schema.users).set({ email, passwordHash: hash, doitChangerMdp: true, actif: true, nom: m.name, prenom: m.surnames })
      .where(eq(schema.users.id, existing.id));
    refresh();
    return { ok: `Mot de passe réinitialisé. Identifiant : ${email} — mot de passe provisoire (affiché une seule fois) : ${pwd}` };
  }
  try {
    await db.insert(schema.users).values({ email, nom: m.name, prenom: m.surnames, role: "adherent", jcUserId, passwordHash: hash, doitChangerMdp: true });
  } catch {
    return { error: `L'adresse ${email} est déjà utilisée par un autre compte.` };
  }
  refresh();
  return { ok: `Accès créé. Identifiant : ${email} — mot de passe provisoire (affiché une seule fois) : ${pwd}` };
}

export async function toggleMemberAccess(jcUserId: number) {
  await requireAdmin();
  const [u] = await db.select().from(schema.users).where(eq(schema.users.jcUserId, jcUserId));
  if (u) await db.update(schema.users).set({ actif: !u.actif }).where(eq(schema.users.id, u.id));
  refresh();
}

/** Fiche adhérent : envoie (ou renvoie) l'e-mail de premier accès. */
export async function sendWelcome(jcUserId: number, _: AccessState): Promise<AccessState> {
  await requireAdmin();
  const r = await inviteMember(jcUserId);
  refresh();
  return r.ok ? { ok: `E-mail de premier accès ${r.msg === "simulé" ? "préparé (mode simulation : rien n'est parti)" : "envoyé"}. Le lien pour choisir le mot de passe est valable 7 jours.` }
    : { error: `E-mail non envoyé : ${r.msg}.` };
}

/** Liste des adhérents : e-mail de premier accès à tous les adhérents actifs jamais connectés. */
export async function sendWelcomeToAll(): Promise<string> {
  await requireAdmin();
  const ids = await membersToInvite();
  let ok = 0;
  const failed: string[] = [];
  for (const { id } of ids) {
    const r = await inviteMember(id);
    if (r.ok) ok++;
    else failed.push(id.toString());
  }
  refresh();
  return `${ok} e-mail${ok > 1 ? "s" : ""} de premier accès envoyé${ok > 1 ? "s" : ""}` +
    (failed.length ? `, ${failed.length} adhérent${failed.length > 1 ? "s" : ""} sans adresse e-mail utilisable (à corriger dans leur fiche).` : ".");
}
