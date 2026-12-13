import "server-only";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { readSession } from "./session";
import { q } from "./jc";

export type Member = {
  jcUserId: number; nom: string; prenom: string; civilite: string; civiliteLongue: string; code: string;
  /** true si un administrateur consulte l'espace de cet adhérent */
  asAdmin: boolean;
};

/** Adhérent courant : compte adhérent relié à un adhérent d'origine, ou admin en consultation. */
export async function getMember(): Promise<Member> {
  const s = await readSession();
  if (!s) redirect("/connexion");
  const [u] = await db.select().from(schema.users).where(eq(schema.users.id, s.userId));
  if (!u || !u.actif) redirect("/connexion");
  let jcUserId: number | null = null;
  if (u.role === "adherent") {
    if (u.doitChangerMdp) redirect("/mot-de-passe"); // mot de passe provisoire : à changer avant tout
    jcUserId = u.jcUserId;
  }
  else if (u.role === "admin") jcUserId = s.actAs ?? null;
  if (!jcUserId) redirect(u.role === "admin" ? "/utilisateurs/espace-adherent" : "/acces-refuse");
  const [m] = await q<{ name: string; surnames: string; label: string | null; long_label: string | null; adherent_code: string }>(
    `select u.name, u.surnames, c.short_label as label, c.label as long_label, u.adherent_code from jc."user" u left join jc.civility c on c.id = u.civility_id
      where u.id = $1 and u.is_active and u.roles like '%ROLE_MEMBER%'`, [jcUserId]);
  if (!m) redirect("/acces-refuse");
  return { jcUserId, nom: m.name, prenom: m.surnames, civilite: m.label ?? "", civiliteLongue: m.long_label ?? "", code: m.adherent_code, asAdmin: u.role === "admin" };
}
