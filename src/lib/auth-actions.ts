"use server";
import bcrypt from "bcryptjs";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { and, eq, gte, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { createSession, destroySession } from "./session";
import { getCurrentUser, requireAdmin } from "./auth";

const WINDOW_MIN = 15, MAX_PER_EMAIL = 5, MAX_PER_IP = 20;
// Hash factice : on compare toujours un mot de passe, pour ne pas révéler par le temps de réponse si un email existe.
const DUMMY_HASH = "$2b$12$IuidQUM/StHlD.4KXyDAXeZp6Wb8vYN.CG8FBfDAYmCyxizPpemEq";

export type FormState = { error?: string; ok?: string } | undefined;

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  if (!email || !password) return { error: "Email et mot de passe requis." };

  const since = sql`now() - make_interval(mins => ${WINDOW_MIN})`;
  const [{ byEmail }] = await db.select({ byEmail: sql<number>`count(*)::int` }).from(schema.loginAttempts)
    .where(and(eq(schema.loginAttempts.email, email), eq(schema.loginAttempts.success, false), gte(schema.loginAttempts.at, since)));
  const [{ byIp }] = ip ? await db.select({ byIp: sql<number>`count(*)::int` }).from(schema.loginAttempts)
    .where(and(eq(schema.loginAttempts.ip, ip), eq(schema.loginAttempts.success, false), gte(schema.loginAttempts.at, since))) : [{ byIp: 0 }];
  if (byEmail >= MAX_PER_EMAIL || byIp >= MAX_PER_IP)
    return { error: `Trop de tentatives. Réessayez dans ${WINDOW_MIN} minutes.` };

  const [u] = await db.select().from(schema.users).where(eq(schema.users.email, email));
  const ok = await bcrypt.compare(password, u?.passwordHash ?? DUMMY_HASH);
  await db.insert(schema.loginAttempts).values({ email, ip, success: ok && !!u?.actif });
  if (!u || !ok || !u.actif) return { error: "Identifiants incorrects." };

  await db.update(schema.users).set({ lastLoginAt: new Date() }).where(eq(schema.users.id, u.id));
  await createSession(u.id, u.role as "admin" | "adherent");
  if (u.role === "adherent") redirect(u.doitChangerMdp ? "/mot-de-passe" : "/espace");
  redirect(u.doitChangerMdp ? "/mon-compte?premier=1" : "/");
}

export async function logout() {
  await destroySession();
  redirect("/connexion");
}

function checkStrength(p: string) {
  if (p.length < 12) return "Le mot de passe doit contenir au moins 12 caractères.";
  if (!/[a-z]/.test(p) || !/[A-Z]/.test(p) || !/\d/.test(p)) return "Le mot de passe doit contenir une minuscule, une majuscule et un chiffre.";
  return null;
}

export async function changePassword(_: FormState, form: FormData): Promise<FormState> {
  const me = await getCurrentUser();
  const current = String(form.get("current") ?? ""), next = String(form.get("next") ?? ""), confirm = String(form.get("confirm") ?? "");
  const [u] = await db.select().from(schema.users).where(eq(schema.users.id, me.id));
  if (!(await bcrypt.compare(current, u.passwordHash))) return { error: "Mot de passe actuel incorrect." };
  if (next !== confirm) return { error: "Les deux nouveaux mots de passe ne correspondent pas." };
  if (next === current) return { error: "Le nouveau mot de passe doit être différent de l'ancien." };
  const weak = checkStrength(next);
  if (weak) return { error: weak };
  await db.update(schema.users).set({ passwordHash: await bcrypt.hash(next, 12), doitChangerMdp: false }).where(eq(schema.users.id, me.id));
  return { ok: "Mot de passe modifié." };
}

function tempPassword() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(14));
  let p = Array.from(bytes, (b) => chars[b % chars.length]).join("");
  p = p.slice(0, 11) + "A" + "a" + "7"; // garantit les 3 classes
  return p;
}

export async function createAccount(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const nom = String(form.get("nom") ?? "").trim();
  const prenom = String(form.get("prenom") ?? "").trim() || null;
  const role = "admin"; // les accès adhérents se créent depuis la fiche adhérent (lien avec ses commandes)
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !nom) return { error: "Email valide et nom requis." };
  const pwd = tempPassword();
  try {
    await db.insert(schema.users).values({ email, nom, prenom, role, passwordHash: await bcrypt.hash(pwd, 12), doitChangerMdp: true });
  } catch {
    return { error: "Un compte existe déjà avec cet email." };
  }
  return { ok: `Compte créé. Mot de passe provisoire (à transmettre, il ne sera plus affiché) : ${pwd}` };
}

export async function resetAccount(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const id = Number(form.get("id"));
  const pwd = tempPassword();
  await db.update(schema.users).set({ passwordHash: await bcrypt.hash(pwd, 12), doitChangerMdp: true, actif: true }).where(eq(schema.users.id, id));
  return { ok: `Nouveau mot de passe provisoire (il ne sera plus affiché) : ${pwd}` };
}

export async function toggleAccount(form: FormData) {
  const me = await requireAdmin();
  const id = Number(form.get("id"));
  if (id === me.id) return;
  await db.update(schema.users).set({ actif: sql`not ${schema.users.actif}` }).where(eq(schema.users.id, id));
  refresh();
}
