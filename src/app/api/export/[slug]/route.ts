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
  const etape = new URL(req.url).searchParams.get("etape") ?? "1";
  const q = QUERIES[slug]?.() ?? sql`
    select a.code id_adherent, a.civilite, a.nom, a.prenoms, a.email, a.mobile, a.telephone, m.code code_magasin, m.denomination magasin,
      o.slug operation, c.version, c.qte_magasin, c.qte_zone_primaire, c.qte_zone_totale, c.statut,
      c.livraison_ok, c.facturation_ok, c.devis_ok, c.updated_at
    from commandes c join adherents a on a.id = c.adherent_id join magasins m on m.id = c.magasin_id join operations o on o.id = c.operation_id
    where o.slug = ${slug} order by a.nom`;
  const { rows } = await db.execute(q);
  const name = QUERIES[slug] ? slug : `${slug}-etape${etape}`;
  return new Response(toCsv(rows as Record<string, unknown>[]), {
    headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="${name}.csv"` },
  });
}
