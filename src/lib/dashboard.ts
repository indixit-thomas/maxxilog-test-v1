import "server-only";
import { requireAdmin } from "./auth";
import { q, today } from "./jc";
import { IMAGE_SQL } from "./visuals";
import { getFollowup } from "./admin-followup";

// Tableau de bord admin, calqué sur l'outil d'origine (DashboardController / DashboardPackService / DashboardStatisticsService).

export type DashPack = {
  id: number; name: string; slug: string; validity_start_date: string; validity_end_date: string; operation_category: string | null;
  order_deadline: string | null; delivery_deadline: string | null; billing_deadline: string | null; cadenced_deliveries_deadline: string | null; options_deadline: string | null;
};
type Op = { id: number; slug: string; name: string; parent_id: number | null; is_canceled: boolean; end: string | null; image: string | null };

/** Versions de catalogue, dans l'ordre d'affichage de l'outil d'origine. */
const VERSIONS = ["METROPOLE", "GUAD/MART", "SANS PRIX", "BELGIQUE", "REUNION"];

/** Exemplaires commandés par adhérent sur une opération (magasin + zones), brouillons compris comme à l'origine. */
async function copiesByMember(opId: number) {
  return q<{ user_id: number; version: string | null; qt: number }>(
    `select o.user_id, cv.code version, coalesce(sum(coalesce(r.quantity_store,0) + coalesce(r.quantity_primary_area,0) + coalesce(r.quantity_other_area,0)), 0)::float qt
       from jc.order_pack o join jc.order_pack_store s on s.order_pack_id = o.id
       join jc.order_pack_operation opo on opo.order_pack_store_id = s.id and opo.operation_id = $1
       left join jc.order_pack_operation_order_pack_repiquage x on x.order_pack_operation_id = opo.id
       left join jc.order_pack_repiquage r on r.id = x.order_pack_repiquage_id
       join jc."user" u on u.id = o.user_id left join jc.catalog_version cv on cv.id = u.catalog_version_id
      group by o.user_id, cv.code`, [opId]);
}
const sum = (rows: { qt: number }[]) => rows.reduce((a, r) => a + Number(r.qt), 0);

/** Quantité N-1 : commandes de l'opération parente ; à défaut (ancienne opération hors campagne), sa statistique figée. */
async function parentCopies(parentId: number) {
  const rows = await copiesByMember(parentId);
  if (rows.length) return { total: sum(rows), rows };
  const [s] = await q<{ n: number | null }>(`select nb_copies n from jc.statistics where operation_id = $1 order by id desc limit 1`, [parentId]);
  return { total: Number(s?.n ?? 0), rows };
}

/** Projection finale (calculateProjectionPack) : les adhérents qui n'ont pas encore commandé sont estimés
 *  sur leur quantité N-1 × la variation moyenne N / N-1 des adhérents ayant commandé les deux années. */
function projection(n: { user_id: number; qt: number }[], n1: { user_id: number; qt: number }[], members: number[]) {
  let withN1 = 0, qN1 = 0, withoutN1 = 0;
  const pending: number[] = [];
  for (const id of members) {
    const a = n.find((r) => r.user_id === id), b = n1.find((r) => r.user_id === id);
    if (a && b) { withN1 += Number(a.qt); qN1 += Number(b.qt); }
    else if (b && Number(b.qt) > 0 && !a) pending.push(Number(b.qt));
    else if (a && Number(a.qt) > 0) withoutN1 += Number(a.qt);
  }
  const variation = withN1 / Math.max(qN1, 1);
  return Math.trunc(pending.reduce((x, p) => x + p * variation, 0) + withN1 + withoutN1);
}

const PACK_COLS = `id, name, slug, validity_start_date, validity_end_date, operation_category, order_deadline, delivery_deadline,
  billing_deadline, cadenced_deliveries_deadline, options_deadline`;

export async function getDashboard() {
  await requireAdmin();
  const t = today();
  // Campagnes en cours et à venir : toutes celles qui ne sont pas terminées, de la fin la plus lointaine à la plus proche.
  const current = await q<DashPack>(`select ${PACK_COLS} from jc.pack where validity_end_date >= $1 order by validity_end_date desc, id desc`, [t]);
  // Opérations terminées : celles des campagnes closes et les anciennes opérations hors campagne, de la plus récente à la plus ancienne.
  const closed = await q<Op & { pack_id: number | null }>(
    `select distinct on (o.id) o.id, o.slug, o.name, o.parent_id, coalesce(o.is_canceled, false) is_canceled, ${IMAGE_SQL()},
            coalesce(o.operation_validity_end_date, p.validity_end_date)::text "end", p.id pack_id
       from jc.operations o left join jc.operation_packs op on op.operation_id = o.id left join jc.pack p on p.id = op.pack_id
      where (p.id is not null and p.validity_end_date < $1)
         or (not coalesce(o.is_in_pack, false) and (o.operation_validity_end_date < $1 or coalesce(o.is_canceled, false)))
      order by o.id, p.id desc`, [t]);
  closed.sort((a, b) => (b.end ?? "").localeCompare(a.end ?? "") || b.id - a.id);
  return { current, closed, today: t };
}

/** Bloc d'une campagne en cours : étapes (au niveau de la campagne) et chiffres par opération. */
export async function getPackDashboard(pack: DashPack) {
  const ops = await q<Op & { has_cadenced: boolean; has_contact: boolean; engagements: number; assignments: number }>(
    `select o.id, o.slug, o.name, o.parent_id, coalesce(o.is_canceled, false) is_canceled, o.operation_validity_end_date::text "end", ${IMAGE_SQL()},
            coalesce(o.has_cadenced_deliveries, false) and coalesce(c.has_cadenced_deliveries, false) has_cadenced,
            coalesce(c.is_contact_for_options_enabled, false) has_contact,
            (select count(*) from jc.engagement e where e.operation_id = o.id)::int engagements,
            (select count(*) from jc.assignment a where a.operation_id = o.id)::int assignments
       from jc.operation_packs op join jc.operations o on o.id = op.operation_id
       left join jc.operation_category_config c on c.operation_id = o.id
      where op.pack_id = $1 order by op.is_master desc, o.id`, [pack.id]);
  const f = ops.length ? await getFollowup(ops[0].slug, pack.id) : null;
  const members = f?.members ?? [];
  const done = (k: "s1" | "s2" | "s3" | "s4" | "s5") => members.filter((m) => m.order && !m.order.is_draft && (m.order.no_order_all || m.steps[k])).length;
  const memberIds = members.map((m) => m.user_id);

  const figures = await Promise.all(ops.map(async (op) => {
    const n = await copiesByMember(op.id);
    const parent = op.parent_id ? await parentCopies(op.parent_id) : null;
    const targeted = await q<{ version: string | null; n: number }>(
      `select cv.code version, count(*)::int n from jc.operation_user ou join jc."user" u on u.id = ou.user_id and u.is_active and u.roles like '%ROLE_MEMBER%'
         left join jc.catalog_version cv on cv.id = u.catalog_version_id where ou.operation_id = $1 group by 1`, [op.id]);
    const versions = VERSIONS.map((v) => {
      const rows = n.filter((r) => r.version === v);
      const total = targeted.find((t) => t.version === v)?.n ?? 0;
      return { version: v, qte: sum(rows), done: rows.length, total, pct: total ? Math.floor((rows.length / total) * 10000) / 100 : 0 };
    });
    return {
      op, qte: sum(n), n1: parent?.total ?? null,
      projection: parent ? projection(n, parent.rows.length ? parent.rows : [], memberIds.length ? memberIds : n.map((r) => r.user_id)) : null,
      versions,
    };
  }));

  return {
    ops, figures, total: members.length, has4: ops.some((o) => o.has_cadenced), has5: ops.some((o) => o.has_contact),
    steps: { s1: done("s1"), s2: done("s2"), s3: done("s3"), s4: done("s4"), s5: done("s5") },
    alerts: [
      pack.operation_category === "c" && !ops.some((o) => o.engagements) &&
        "Aucun engagement configuré pour cette campagne. Merci d'importer le fichier des engagements avant de commencer la campagne.",
      pack.operation_category === "d" && !ops.some((o) => o.assignments) &&
        "Aucune affectation configurée pour cette campagne. Merci d'importer le fichier des affectations avant de commencer la campagne.",
    ].filter(Boolean) as string[],
  };
}

/** Chiffres d'une opération terminée : comme l'outil d'origine, la statistique figée si elle existe, sinon le calcul. */
export async function getClosedFigures(op: Op) {
  const [st] = await q<{ n: number | null; p: number | null }>(
    `select nb_copies n, nb_copies_parent p from jc.statistics where operation_id = $1 order by id desc limit 1`, [op.id]);
  if (st) return { qte: Number(st.n ?? 0), n1: Number(st.p ?? 0) };
  const qte = (await parentCopies(op.id)).total;
  const n1 = op.parent_id ? (await parentCopies(op.parent_id)).total : 0;
  return { qte, n1 };
}
