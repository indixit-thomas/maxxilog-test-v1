import "server-only";
import { requireAdmin } from "./auth";
import { db, schema } from "@/db";
import { and, asc, eq, gte, isNull, lt, sql } from "drizzle-orm";

const today = () => new Date().toISOString().slice(0, 10);

export async function getCampagnesEnCours() {
  await requireAdmin();
  return db.query.campagnes.findMany({ where: gte(schema.campagnes.dateFin, today()), orderBy: asc(schema.campagnes.nom) });
}
export async function getCampagnesTerminees() {
  await requireAdmin();
  return db.query.campagnes.findMany({ where: lt(schema.campagnes.dateFin, today()), orderBy: asc(schema.campagnes.nom) });
}
export async function getOperationsByCampagne() {
  await requireAdmin();
  return db.select().from(schema.operations).orderBy(asc(schema.operations.slug));
}
export async function getOperationsHorsCampagne() {
  await requireAdmin();
  return db.select().from(schema.operations).where(isNull(schema.operations.campagneId)).orderBy(asc(schema.operations.nom));
}
export async function getOperation(slug: string) {
  await requireAdmin();
  const [op] = await db.select().from(schema.operations).where(eq(schema.operations.slug, slug));
  if (!op) return null;
  const campagne = op.campagneId ? (await db.select().from(schema.campagnes).where(eq(schema.campagnes.id, op.campagneId)))[0] : null;
  return { op, campagne };
}

export async function getMagasins() {
  await requireAdmin();
  return db.select().from(schema.magasins).orderBy(asc(schema.magasins.code));
}
export async function getSocietes() {
  await requireAdmin();
  return db
    .select({ s: schema.societes, nbMagasins: sql<number>`(select count(*)::int from magasins m where m.societe_id = ${schema.societes.id})` })
    .from(schema.societes).orderBy(asc(schema.societes.code));
}

export async function getAdherents() {
  await requireAdmin();
  const rows = await db.execute<{
    id: number; code: string; nom: string; prenoms: string | null; zone: string; optin_mail: boolean; optin_sms: boolean; actif: boolean;
    mags: { nom: string; cp: string }[] | null;
  }>(sql`
    select a.id, a.code, a.nom, a.prenoms, a.zone, a.optin_mail, a.optin_sms, a.actif,
      (select json_agg(json_build_object('nom', m.denomination, 'cp', left(m.code_postal, 2)) order by m.code)
         from adherent_societes x join magasins m on m.societe_id = x.societe_id where x.adherent_id = a.id) mags
    from adherents a order by a.code`);
  return rows.rows;
}
export async function getAdherentSocietesMagasins() {
  await requireAdmin();
  const rows = await db.execute<{ code: string; nom: string; prenoms: string | null; scode: string; snom: string; mcode: string | null; mnom: string | null }>(sql`
    select a.code, a.nom, a.prenoms, s.code scode, s.nom snom, m.code mcode, m.denomination mnom
    from adherents a join adherent_societes x on x.adherent_id = a.id join societes s on s.id = x.societe_id
    left join magasins m on m.societe_id = s.id order by a.code, s.code, m.code`);
  return rows.rows;
}

export async function getCommandes(operationId: number) {
  await requireAdmin();
  const rows = await db.execute<{
    id: number; civilite: string | null; nom: string; prenoms: string | null; email: string | null; mobile: string | null; telephone: string | null;
    magasin: string; cp: string; operation: string; qte_magasin: number; qte_zone_primaire: number; qte_zone_totale: number; statut: string;
  }>(sql`
    select c.id, a.civilite, a.nom, a.prenoms, a.email, a.mobile, a.telephone, m.denomination magasin, left(m.code_postal, 2) cp,
      o.nom operation, c.qte_magasin, c.qte_zone_primaire, c.qte_zone_totale, c.statut
    from commandes c join adherents a on a.id = c.adherent_id join magasins m on m.id = c.magasin_id join operations o on o.id = c.operation_id
    where c.operation_id = ${operationId} order by (c.statut = 'Ordres passés') desc, a.nom`);
  return rows.rows;
}

export type StepStats = { done: number; total: number };
export async function getDashboard() {
  await requireAdmin();
  const campagnes = await db.query.campagnes.findMany({ where: gte(schema.campagnes.dateFin, today()), orderBy: asc(schema.campagnes.dateDebut) });
  return Promise.all(campagnes.map(async (c) => {
    const ops = await db.select().from(schema.operations).where(eq(schema.operations.campagneId, c.id));
    const opsStats = await Promise.all(ops.map(async (op) => {
      const [s] = (await db.execute<{ total: number; cmd: number; liv: number; fac: number; dev: number; qte: number }>(sql`
        select count(distinct adherent_id)::int total,
          count(distinct adherent_id) filter (where statut = 'Ordres passés')::int cmd,
          count(distinct adherent_id) filter (where livraison_ok)::int liv,
          count(distinct adherent_id) filter (where facturation_ok)::int fac,
          count(distinct adherent_id) filter (where devis_ok)::int dev,
          coalesce(sum(qte_magasin + qte_zone_totale), 0)::int qte
        from commandes where operation_id = ${op.id}`)).rows;
      const versions = (await db.execute<{ version: string; total: number; done: number; qte: number }>(sql`
        select v.version, count(distinct c.adherent_id)::int total,
          count(distinct c.adherent_id) filter (where c.statut = 'Ordres passés')::int done,
          coalesce(sum(c.qte_magasin + c.qte_zone_totale), 0)::int qte
        from (values ('METROPOLE'), ('GUAD/MART'), ('SANS PRIX'), ('BELGIQUE'), ('REUNION')) v(version)
        left join commandes c on c.version = v.version and c.operation_id = ${op.id}
        group by v.version`)).rows;
      return { op, s, versions };
    }));
    return { c, opsStats };
  }));
}

export async function updateStatuts(ids: number[], statut: string) {
  await requireAdmin();
  if (!ids.length) return;
  await db.update(schema.commandes).set({ statut, updatedAt: new Date() }).where(and(sql`${schema.commandes.id} in ${ids}`));
}
