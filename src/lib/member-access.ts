"use server";
import bcrypt from "bcryptjs";
import { refresh } from "next/cache";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "./auth";
import { q } from "./jc";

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
