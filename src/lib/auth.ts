import "server-only";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { readSession } from "./session";

export type CurrentUser = { id: number; email: string; civilite: string | null; nom: string; prenom: string | null; role: "admin" | "adherent"; doitChangerMdp: boolean };

/** Couche d'accès : vérifie la session ET l'état du compte en base à chaque requête. */
export async function getCurrentUser(): Promise<CurrentUser> {
  const s = await readSession();
  if (!s) redirect("/connexion");
  const [u] = await db.select().from(schema.users).where(eq(schema.users.id, s.userId));
  if (!u || !u.actif) redirect("/connexion");
  return { id: u.id, email: u.email, civilite: u.civilite, nom: u.nom, prenom: u.prenom, role: u.role as CurrentUser["role"], doitChangerMdp: u.doitChangerMdp };
}

export async function requireAdmin(): Promise<CurrentUser> {
  const u = await getCurrentUser();
  if (u.role !== "admin") redirect("/acces-refuse");
  return u;
}
