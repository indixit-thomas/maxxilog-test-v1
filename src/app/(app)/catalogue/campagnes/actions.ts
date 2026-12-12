"use server";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";

export type CampagneState = { error?: string; values?: Record<string, string> } | undefined;

const keep = (f: FormData) => Object.fromEntries([...f.entries()].filter(([k]) => !k.startsWith("$")).map(([k, v]) => [k, String(v)]));

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const optDate = (f: FormData, k: string) => (DATE.test(str(f, k)) ? str(f, k) : null);

function parse(f: FormData) {
  const nom = str(f, "nom"), slug = str(f, "slug").toUpperCase();
  const dateDebut = str(f, "dateDebut"), dateFin = str(f, "dateFin");
  const opSlug = str(f, "opSlug").toUpperCase(), opNom = str(f, "opNom");
  if (!nom || !slug) return { error: "Le nom et le slug de la campagne sont obligatoires." } as const;
  if (!/^[A-Z0-9_-]{2,30}$/.test(slug) || (opSlug && !/^[A-Z0-9_-]{2,30}$/.test(opSlug)))
    return { error: "Les slugs ne peuvent contenir que des lettres, chiffres, - et _ (30 caractères max)." } as const;
  if (!DATE.test(dateDebut) || !DATE.test(dateFin)) return { error: "Les dates de début et de fin sont obligatoires." } as const;
  if (dateFin < dateDebut) return { error: "La date de fin doit être après la date de début." } as const;
  if ((opSlug && !opNom) || (!opSlug && opNom)) return { error: "Pour l'opération, renseignez le slug et le nom." } as const;
  return {
    campagne: {
      nom, slug, dateDebut, dateFin,
      clotureCommande: optDate(f, "clotureCommande"), clotureLivraison: optDate(f, "clotureLivraison"),
      clotureFacturation: optDate(f, "clotureFacturation"), clotureDevis: optDate(f, "clotureDevis"),
    },
    operation: opSlug ? { slug: opSlug, nom: opNom, quantiteN1: Math.max(0, parseInt(str(f, "quantiteN1") || "0", 10) || 0) } : null,
  } as const;
}

const isUnique = (e: unknown) => String((e as { cause?: { code?: string } })?.cause?.code ?? (e as { code?: string })?.code) === "23505";

export async function createCampagne(_: CampagneState, f: FormData): Promise<CampagneState> {
  await requireAdmin();
  const p = parse(f);
  if ("error" in p) return { error: p.error, values: keep(f) };
  try {
    await db.transaction(async (tx) => {
      const [c] = await tx.insert(schema.campagnes).values(p.campagne).returning();
      if (p.operation) await tx.insert(schema.operations).values({ ...p.operation, campagneId: c.id });
    });
  } catch (e) {
    if (isUnique(e)) return { error: "Ce slug (campagne ou opération) existe déjà.", values: keep(f) };
    throw e;
  }
  redirect("/catalogue/campagnes");
}

export async function updateCampagne(_: CampagneState, f: FormData): Promise<CampagneState> {
  await requireAdmin();
  const id = Number(f.get("id"));
  const p = parse(f);
  if ("error" in p) return { error: p.error, values: keep(f) };
  try {
    await db.transaction(async (tx) => {
      await tx.update(schema.campagnes).set(p.campagne).where(eq(schema.campagnes.id, id));
      if (p.operation) {
        const [existing] = await tx.select().from(schema.operations).where(eq(schema.operations.campagneId, id)).limit(1);
        if (existing) await tx.update(schema.operations).set(p.operation).where(eq(schema.operations.id, existing.id));
        else await tx.insert(schema.operations).values({ ...p.operation, campagneId: id });
      }
    });
  } catch (e) {
    if (isUnique(e)) return { error: "Ce slug (campagne ou opération) existe déjà.", values: keep(f) };
    throw e;
  }
  redirect("/catalogue/campagnes");
}
