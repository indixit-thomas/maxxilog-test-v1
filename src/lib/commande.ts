import "server-only";
import { q, today } from "./jc";
import { IMAGE_SQL } from "./visuals";

export * from "./commande-rules";
import { cadencedOp, type Billing, type Cadence, type Delivery, type Operation, type Order, type Pack, type Quotas, type Quotes, type Repiquage, type Store, type Steps, type Line } from "./commande-rules";

// ------------------------------------------------------------------ lecture
const PACK_COLS = `p.id, p.name, p.slug, p.description, p.description_step1, p.validity_start_date, p.validity_end_date,
  p.order_deadline, p.delivery_deadline, p.billing_deadline, p.operation_category, p.cadenced_deliveries_deadline, p.options_deadline`;

/** Campagnes proposées à l'adhérent (ouvertes = date du jour dans la période de validité). */
export async function getMemberPacks(uid: number) {
  const t = today();
  const rows = await q<Pack>(
    `select ${PACK_COLS} from jc.pack p join jc.pack_user pu on pu.pack_id = p.id and pu.user_id = $1
      where p.pack_version = 3 order by p.validity_start_date desc, p.id desc`, [uid]);
  return {
    open: rows.filter((p) => p.validity_start_date <= t && p.validity_end_date >= t),
    past: rows.filter((p) => p.validity_end_date < t),
  };
}

async function getMemberPack(uid: number, slug: string) {
  const [p] = await q<Pack>(
    `select ${PACK_COLS} from jc.pack p join jc.pack_user pu on pu.pack_id = p.id and pu.user_id = $1 where p.slug = $2`, [uid, slug]);
  return p ?? null;
}

export async function getOperations(packId: number) {
  return q<Operation>(
    `select o.id, o.name, o.slug, o.description, o.nb_pages, o.format_width, o.format_length, o.weight, o.nb_by_package,
            o.nb_by_pallet, o.min_by_order, o.min_by_repiquage, o.recycling_fee, o.rounded_by,
            o.operation_validity_start_date, o.operation_validity_end_date, o.distributor_delivery_date,
            coalesce(ps.price_store, 0) price_store, coalesce(ps.price_primary, 0) price_primary,
            coalesce(ps.price_complementary, 0) price_complementary, coalesce(ps.is_degressive_price, false) is_degressive,
            coalesce((select json_agg(json_build_object('to', d.to_value, 'price', d.price) order by d.id)
                        from jc.operation_price_decreasing d where d.operation_price_simple_id = ps.id), '[]') tiers,
            coalesce(c.is_primary_area, false) has_primary, coalesce(c.complementary_quantity, false) has_complementary,
            coalesce(c.is_order_not_mandatory, false) cfg_no_order, (coalesce(o.has_cadenced_deliveries, false) and coalesce(c.has_cadenced_deliveries, false)) has_cadenced,
            coalesce(c.is_contact_for_options_enabled, false) has_contact, ${IMAGE_SQL()},
            o.catalog_delivery_start_date, o.catalog_delivery_end_date, o.catalog_validity_start_date, o.catalog_validity_end_date,
            coalesce(o.has_repiquage, false) has_repiquage, coalesce(o.is_repiquage_from_hq, false) from_hq,
            o.repiquage_id hq_repiquage_id, r.name hq_repiquage, coalesce(o.is_order_not_mandatory, false) is_order_not_mandatory
       from jc.operation_packs op join jc.operations o on o.id = op.operation_id
       left join jc.operation_price_simple ps on ps.operation_id = o.id and coalesce(ps.pack_number, 0) = 0
       left join jc.operation_category_config c on c.operation_id = o.id
       left join jc.repiquages r on r.id = o.repiquage_id
      where op.pack_id = $1 and not coalesce(o.is_canceled, false)
      order by op.is_master desc, o.id`, [packId]);
}

/** Magasins de l'adhérent : actifs, de ses sociétés actives (ordre de l'outil d'origine : code postal puis nom). */
export async function getStores(uid: number) {
  return q<Store>(
    `select s.id, s.code, s.name, s.city, s.company_id from jc.stores s
       join jc.companies c on c.id = s.company_id and c.is_active
       join jc.user_company uc on uc.company_id = s.company_id and uc.user_id = $1
      where s.is_active order by s.zip_code, s.name`, [uid]);
}

/** Repiquages proposés à l'adhérent : ceux de ses magasins, neutres d'abord, puis ceux au choix de l'adhérent. */
export async function getRepiquages(storeIds: number[]) {
  return q<Repiquage>(
    `select distinct r.id, r.name, t.code, t.name type_name, t.is_min_by_repiquage_checked min_checked, (t.code = 'NEUTRE') neutral
       from jc.repiquages_stores rs join jc.repiquages r on r.id = rs.repiquage_id and r.is_active
       join jc.repiquage_types t on t.id = r.repiquage_type_id
      where rs.store_id = any($1::bigint[]) and (t.code = 'NEUTRE' or t.is_member_choice)
      order by neutral desc, type_name, r.name`, [storeIds]);
}

/** Types des repiquages donnés (pour les contrôles de minimum et de mélange neutre / adhérent). */
export async function getRepiquageTypes(ids: number[]) {
  return q<Repiquage>(
    `select r.id, r.name, t.code, t.name type_name, t.is_min_by_repiquage_checked min_checked
       from jc.repiquages r join jc.repiquage_types t on t.id = r.repiquage_type_id where r.id = any($1::bigint[])`, [ids]);
}

export async function getQuotas(ops: Operation[], storeIds: number[]): Promise<Quotas> {
  const first = ops[0]?.id ?? 0;
  const [zp, eng, asg] = await Promise.all([
    q<{ operation_id: number; store_id: number; quantity: number }>(
      `select operation_id, store_id, quantity from jc.primary_area where operation_id = any($1::bigint[]) and store_id = any($2::bigint[])`,
      [ops.filter((o) => o.has_primary).map((o) => o.id), storeIds]),
    q<{ store_id: number; quantity: number }>(`select store_id, quantity from jc.engagement where operation_id = $1 and store_id = any($2::bigint[])`, [first, storeIds]),
    q<{ store_id: number; quantity: number }>(`select store_id, quantity from jc.assignment where operation_id = $1 and store_id = any($2::bigint[])`, [first, storeIds]),
  ]);
  return {
    zp: Object.fromEntries(zp.map((r) => [`${r.store_id}_${r.operation_id}`, Number(r.quantity) || 0])),
    eng: Object.fromEntries(eng.map((r) => [r.store_id, Number(r.quantity) || 0])),
    asg: Object.fromEntries(asg.map((r) => [r.store_id, Number(r.quantity) || 0])),
  };
}

export async function getOrder(uid: number, packId: number): Promise<Order | null> {
  const [o] = await q<Omit<Order, "lines">>(
    `select id, is_draft, no_order_all, coalesce(amount_repiquage, 0) amount_repiquage, coalesce(amount_options, 0) amount_options,
            to_char(updated_at, 'DD/MM/YYYY HH24:MI') updated_at,
            coalesce(cadenced_deliveries_refuse, false) cad_refuse, coalesce(cadenced_delivery_total_amount, 0) cad_total,
            case when contact_required_at is null then null else coalesce(contact_required, false) end contact_required,
            to_char(contact_required_at, 'DD/MM/YYYY HH24:MI') contact_at
       from jc.order_pack where user_id = $1 and pack_id = $2 order by id desc limit 1`, [uid, packId]);
  if (!o) return null;
  const lines = await q<Line>(
    `select opo.id opo_id, s.store_id, opo.operation_id, coalesce(opo.no_order, false) no_order, r.id rep_link_id, r.repiquage_id,
            coalesce(r.price, 0) price, coalesce(r.quantity_store, 0) qs, coalesce(r.quantity_primary_area, 0) qp,
            coalesce(r.quantity_other_area, 0) qo
       from jc.order_pack_store s join jc.order_pack_operation opo on opo.order_pack_store_id = s.id
       left join jc.order_pack_operation_order_pack_repiquage x on x.order_pack_operation_id = opo.id
       left join jc.order_pack_repiquage r on r.id = x.order_pack_repiquage_id
      where s.order_pack_id = $1`, [o.id]);
  return { ...o, lines };
}

async function getDeliveries(orderId: number) {
  return q<Delivery>(
    `select d.order_pack_operation_id opo_id, d.type, d.delivery_point_id, d.quantity
       from jc.order_pack_delivery d join jc.order_pack_operation opo on opo.id = d.order_pack_operation_id
      where opo.order_pack_id = $1`, [orderId]);
}

async function getCadences(orderId: number) {
  return q<Cadence>(
    `select cds.order_pack_operation_id opo_id, s.store_id, cds.activate_cadenced_deliveries active,
            coalesce((select json_agg(json_build_object('week', cd.week, 'quantity', cd.quantity, 'amount', coalesce(cd.amount, 0)) order by cd.id)
                        from jc.order_pack_cadenced_delivery cd where cd.order_pack_cadenced_deliveries_id = cds.id), '[]') "rows"
       from jc.order_pack_cadenced_deliveries cds join jc.order_pack_operation opo on opo.id = cds.order_pack_operation_id
       join jc.order_pack_store s on s.id = opo.order_pack_store_id
      where opo.order_pack_id = $1 order by cds.id`, [orderId]);
}

/** Devis transport des magasins : prix par nombre de palettes. */
export async function getQuotes(storeIds: number[]): Promise<Quotes> {
  const rows = await q<{ store_id: number; quantity: number; price: number }>(
    `select q.store_id, qq.quantity, qq.price from jc.delivery_quote q join jc.delivery_quote_quantity qq on qq.delivery_quote_id = q.id
      where q.store_id = any($1::bigint[])`, [storeIds]);
  const out: Quotes = {};
  for (const r of rows) (out[r.store_id] ??= {})[Number(r.quantity)] = Number(r.price);
  return out;
}

async function getBillings(orderId: number) {
  return q<Billing>(`select company_id, amount from jc.order_pack_billing where order_pack_id = $1`, [orderId]);
}

export type Point = { id: number; name: string; city: string | null; zip_code: string | null; type: string | null; store_id: number | null };
/** Lieux de livraison de l'adhérent (rattachés à ses magasins) et distributeurs. */
export async function getPoints(storeIds: number[]) {
  const own = await q<Point>(
    `select dp.id, dp.name, dp.city, dp.zip_code, t.label type, dps.store_id
       from jc.delivery_points dp join jc.delivery_point_store dps on dps.delivery_point_id = dp.id
       left join jc.delivery_point_type t on t.id = dp.delivery_point_type_id
      where dp.is_active and dps.store_id = any($1::bigint[]) and coalesce(t.label, '') <> 'Distributeur'
      order by (t.label = 'Magasin') desc, dp.name`, [storeIds]);
  const distributors = await q<Point>(
    `select dp.id, dp.name, dp.city, dp.zip_code, t.label type, null::bigint store_id
       from jc.delivery_points dp join jc.delivery_point_type t on t.id = dp.delivery_point_type_id
      where dp.is_active and t.label = 'Distributeur' order by dp.name`);
  return { own, distributors };
}

/** Choix de l'étape 2, comme l'outil d'origine : 1 = magasin (magasin, dépôt, autre), 2 = zone primaire (MEDIAPOST), 3 = distribution (tous les distributeurs). */
export type DeliveryChoices = Record<1 | 2 | 3, { id: number; name: string; city: string | null }[]>;
export async function getDeliveryChoices(storeIds: number[]): Promise<DeliveryChoices> {
  const rows = await q<{ id: number; name: string; city: string | null; type_id: number; company: string | null }>(
    `select distinct dp.id, dp.name, dp.city, dp.delivery_point_type_id type_id, dp.pdl_company company
       from jc.delivery_points dp join jc.delivery_point_store dps on dps.delivery_point_id = dp.id
      where dp.is_active and dps.store_id = any($1::bigint[]) order by dp.name`, [storeIds]);
  const pick = (f: (r: (typeof rows)[number]) => boolean) => rows.filter(f).map(({ id, name, city }) => ({ id, name, city }));
  return {
    1: pick((r) => [2, 3, 4].includes(Number(r.type_id))),
    2: pick((r) => Number(r.type_id) === 1 && r.company === "MEDIAPOST"),
    3: pick((r) => Number(r.type_id) === 1),
  };
}

export type Company = { id: number; name: string; code: string | null };
export async function getCompanies(uid: number) {
  return q<Company>(
    `select c.id, c.name, c.code from jc.companies c join jc.user_company uc on uc.company_id = c.id and uc.user_id = $1
      where c.is_active order by c.name`, [uid]);
}

/** Étapes terminées, comme l'outil d'origine : 1 = quantités validées, 2 et 3 = choix enregistrés,
 *  4 = livraison cadencée refusée ou devis validé (seulement si une opération la propose),
 *  5 = réponse à la question « être contacté pour les options » (seulement si une opération la pose). */
export function stepStatus(order: Order | null, deliveries: Delivery[], billings: Billing[], has4 = false, cadences: Cadence[] = [], has5 = false): Steps {
  if (!order) return { s1: false, s2: false, s3: false, s4: false, has4, s5: false, has5, validated: false };
  const s1 = !order.is_draft;
  const s2 = s1 && (order.no_order_all || deliveries.length > 0);
  const s3 = s1 && (order.no_order_all || billings.length > 0);
  const s4 = s1 && (!has4 || order.no_order_all || order.cad_refuse || cadences.some((c) => c.rows.length > 0));
  const s5 = s1 && (!has5 || order.no_order_all || order.contact_at !== null);
  return { s1, s2, s3, s4, has4, s5, has5, validated: s1 && s2 && s3 && s4 && s5 };
}

/** Montant par défaut de chaque société : somme des montants de ses magasins dans la commande. */
export async function defaultBillings(orderId: number) {
  return q<{ company_id: number; amount: number }>(
    `select s.company_id, sum(coalesce(ops.amount_repiquage, 0) + coalesce(ops.amount_options, 0)) amount
       from jc.order_pack_store ops join jc.stores s on s.id = ops.store_id where ops.order_pack_id = $1 group by 1`, [orderId]);
}

/** Campagne close : plus aucune saisie possible pour l'adhérent. */
export const isClosed = (pack: Pack) => pack.validity_end_date < today();

/** Tout ce dont les écrans de commande ont besoin, en une fois. */
export async function loadOrderContext(uid: number, slug: string) {
  const pack = await getMemberPack(uid, slug);
  if (!pack) return null;
  const [ops, stores, order] = await Promise.all([getOperations(pack.id), getStores(uid), getOrder(uid, pack.id)]);
  const [deliveries, billings, cadences] = order
    ? await Promise.all([getDeliveries(order.id), getBillings(order.id), getCadences(order.id)]) : [[], [], []];
  const has4 = cadencedOp(ops) !== null, has5 = ops.some((o) => o.has_contact);
  return { pack, ops, stores, order, deliveries, billings, cadences, steps: stepStatus(order, deliveries, billings, has4, cadences, has5) };
}

// ------------------------------------------------------------------ informations adhérent
export type MemberInfo = {
  adherent_code: string; name: string; surnames: string; civility: string | null; email: string | null; phone_number: string | null;
  cellphone: string | null; accept_email: boolean; accept_sms: boolean; is_substitute: boolean | null; substitute: string | null;
  catalog_version: string | null;
};
export async function getMemberInfo(uid: number) {
  const [m] = await q<MemberInfo>(
    `select u.adherent_code, u.name, u.surnames, c.label civility, u.email, u.phone_number, u.cellphone,
            coalesce(u.accept_email, false) accept_email, coalesce(u.accept_sms, false) accept_sms, u.is_substitute, u.substitute,
            cv.name catalog_version
       from jc."user" u left join jc.civility c on c.id = u.civility_id left join jc.catalog_version cv on cv.id = u.catalog_version_id
      where u.id = $1`, [uid]);
  return m;
}

export async function getStoreRepiquageList(uid: number) {
  return q<{ store: string; code: string; repiquage: string; type: string }>(
    `select s.name store, s.code, r.name repiquage, t.name type from jc.stores s
       join jc.user_company uc on uc.company_id = s.company_id and uc.user_id = $1
       join jc.repiquages_stores rs on rs.store_id = s.id join jc.repiquages r on r.id = rs.repiquage_id and r.is_active
       join jc.repiquage_types t on t.id = r.repiquage_type_id
      where s.is_active and t.code = 'ADHERENT' order by s.code, r.name`, [uid]);
}
