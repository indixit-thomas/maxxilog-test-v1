import { sql } from "drizzle-orm";
import { db } from "@/db";
import { toCsv } from "@/lib/csv";
import { readSession } from "@/lib/session";

const QUERIES: Record<string, () => ReturnType<typeof sql>> = {
  magasins: () => sql`select code, siret, denomination, adresse, code_postal, ville, telephone, fax from magasins order by code`,
  societes: () => sql`select code, nom, siret from societes order by code`,
  adherents: () => sql`select code id_adherent, civilite, nom, prenoms, email, mobile, telephone, zone, optin_mail, optin_sms, actif from adherents order by code`,
};

export async function GET(req: Request, ctx: RouteContext<"/api/export/[slug]">) {
  const session = await readSession();
  if (session?.role !== "admin") return new Response("Accès refusé", { status: 401 });
  const { slug } = await ctx.params;
  if (slug === "adherents") {
    const { listAdminMembers } = await import("@/lib/admin-members");
    const rows = (await listAdminMembers(true)).map((r) => ({ "Id adhérent": r.code, Nom: r.name, "Prénoms": r.surnames, "E-mail": r.email,
      "Zone géographique": r.zone, "Accepte e-mail": r.accept_email ? 1 : 0, "Accepte sms": r.accept_sms ? 1 : 0, Actif: r.is_active ? 1 : 0,
      "Nbre Mag.": r.mags.length, Magasins: r.mags.map((m) => m.name).join(", ") }));
    return new Response(toCsv(rows), { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="adherents.csv"' } });
  }
  if (slug === "devis-transport") {
    const { listDevis } = await import("@/lib/devis");
    const rows = (await listDevis()).map((r) => ({ "Code Mag": r.code, "Nom Mag": r.name, "Tarif 1 palette": r.t1, "Tarif 2 palettes": r.t2, "Tarif 3 palettes": r.t3, "Tarif 4 palettes et plus": r.t4 }));
    return new Response(toCsv(rows), { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="devis-transport.csv"' } });
  }
  const etape = new URL(req.url).searchParams.get("etape") ?? "1";
  if (!QUERIES[slug]) {
    const { getFollowup, status1, stepLabel } = await import("@/lib/admin-followup");
    const f = await getFollowup(slug);
    if (!f) return new Response("Opération introuvable", { status: 404 });
    const base = (m: (typeof f.members)[number]) => ({ "Id adhérent": m.code, Civilité: m.civility, Nom: m.name, "Prénoms": m.surnames, "E-mail": m.email,
      Mobile: m.mobile, "Téléphone": m.phone, Magasins: m.stores });
    let rows: Record<string, unknown>[];
    if (etape === "2") rows = f.members.flatMap((m) => m.deliveries.map((d) => ({ ...base(m), "Opération": d.op, Type: d.type, "Lieu de livraison": d.point, "Quantité": d.quantity })));
    else if (etape === "3") rows = f.members.flatMap((m) => m.billings.map((b) => ({ ...base(m), "Société": b.company, Montant: b.amount })));
    else if (etape === "6") rows = f.members.map((m) => ({ ...base(m), "Étape 1": stepLabel(m, m.steps.s1), "Étape 2": stepLabel(m, m.steps.s2), "Étape 3": stepLabel(m, m.steps.s3) }));
    else rows = f.members.map((m) => ({ ...base(m), "Quantité magasin": m.qs, "Quantité zone primaire": m.qp, "Quantité zone complémentaire": m.qo,
      "Montant HT": m.amount, Statut: status1(m), "Dernière modification": m.updated_at }));
    return new Response(toCsv(rows), { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="${slug}-etape${etape}.csv"` } });
  }
  const { rows } = await db.execute(QUERIES[slug]());
  return new Response(toCsv(rows as Record<string, unknown>[]), {
    headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="${slug}.csv"` },
  });
}
