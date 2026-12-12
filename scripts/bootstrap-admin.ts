/* Crée le premier compte administrateur si aucun n'existe (ADMIN_EMAIL + ADMIN_INITIAL_PASSWORD). */
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db, schema } from "../src/db";

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const pwd = process.env.ADMIN_INITIAL_PASSWORD;
  if (!email || !pwd) { console.log("ADMIN_EMAIL / ADMIN_INITIAL_PASSWORD absents : pas de création d'admin"); process.exit(0); }
  const admins = await db.select().from(schema.users).where(eq(schema.users.role, "admin"));
  if (admins.length) { console.log("Un administrateur existe déjà"); process.exit(0); }
  await db.insert(schema.users).values({ email, nom: process.env.ADMIN_NOM ?? "Admin", prenom: process.env.ADMIN_PRENOM ?? null,
    role: "admin", passwordHash: await bcrypt.hash(pwd, 12), doitChangerMdp: true });
  console.log(`Administrateur créé : ${email}`);
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
