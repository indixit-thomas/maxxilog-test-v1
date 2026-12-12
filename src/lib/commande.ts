import "server-only";
import { q, today } from "./jc";

// ------------------------------------------------------------------ types
export type Pack = {
  id: number; name: string; slug: string; description: string | null; description_step1: string | null;
  validity_start_date: string; validity_end_date: string; order_deadline: string | null;
  delivery_deadline: string | null; billing_deadline: string | null; operation_category: string | null;
};

export type Operation = {
  id: number; name: string; slug: string; description: string | null;
  nb_pages: number | null; format_width: number | null; format_length: number | null; weight: number | null;
  nb_by_package: number | null; nb_by_pallet: number | null; min_by_order: number | null; min_by_repiquage: number | null;
  recycling_fee: number | null; rounded_by: string | null;
  operation_validity_start_date: string | null; operation_validity_end_date: string | null;
  distributor_delivery_date: string | null;
  price_store: number; price_primary: number; price_complementary: number;
  /** quantités saisissables */
  has_primary: boolean; has_complementary: boolean; has_repiquage: boolean; is_order_not_mandatory: boolean;
};

export type Store = { id: number; code: string; name: string; city: string | null; company_id: number };
export type Repiquage = { id: number; name: string; code: string; type_name: string; min_checked: boolean };

export type Line = {
  opo_id: number; store_id: number; operation_id: number; no_order: boolean;
  rep_link_id: number | null; repiquage_id: number | null; price: number;
  qs: number; qp: number; qo: number;
};

export type Order = {
  id: number; is_draft: boolean; no_order_all: boolean; amount_repiquage: number; amount_options: number;
  updated_at: string | null; lines: Line[];
};

export type Steps = { s1: boolean; s2: boolean; s3: boolean; validated: boolean };

// ------------------------------------------------------------------ lecture
const PACK_COLS = `p.id, p.name, p.slug, p.description, p.description_step1, p.validity_start_date, p.validity_end_date,
  p.order_deadline, p.delivery_deadline, p.billing_deadline, p.operation_category`;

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

export async function getMemberPack(uid: number, slug: string) {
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
            coalesce(ps.price_complementary, 0) price_complementary,
            coalesce(c.is_primary_area, o.is_primary_area, false) has_primary,
            coalesce(c.complementary_quantity, false) has_complementary,
            coalesce(c.has_repiquage, o.has_repiquage, false) has_repiquage,
            coalesce(c.is_order_not_mandatory, o.is_order_not_mandatory, false) is_order_not_mandatory
       from jc.operation_packs op join jc.operations o on o.id = op.operation_id
       left join jc.operation_price_simple ps on ps.operation_id = o.id and ps.pack_number = 0
       left join jc.operation_category_config c on c.operation_id = o.id
      where op.pack_id = $1 and not coalesce(o.is_canceled, false)
      order by op.is_master desc, o.id`, [packId]);
}

export async function getStores(uid: number) {
  return q<Store>(
    `select s.id, s.code, s.name, s.city, s.company_id from jc.stores s
       join jc.user_company uc on uc.company_id = s.company_id and uc.user_id = $1
      where s.is_active order by s.code`, [uid]);
}

export async function getRepiquages(storeIds: number[]) {
  const rows = await q<Repiquage & { store_id: number }>(
    `select s.id store_id, r.id, r.name, t.code, t.name type_name, t.is_min_by_repiquage_checked min_checked
       from unnest($1::bigint[]) s(id)
       join jc.repiquages r on r.is_active and (r.is_for_all or exists
            (select 1 from jc.repiquages_stores rs where rs.repiquage_id = r.id and rs.store_id = s.id))
       join jc.repiquage_types t on t.id = r.repiquage_type_id
      order by t.id, r.name`, [storeIds]);
  const map = new Map<number, Repiquage[]>();
  for (const { store_id, ...r } of rows) map.set(store_id, [...(map.get(store_id) ?? []), r]);
  return map;
}

export async function getOrder(uid: number, packId: number): Promise<Order | null> {
  const [o] = await q<Omit<Order, "lines">>(
    `select id, is_draft, no_order_all, coalesce(amount_repiquage, 0) amount_repiquage, coalesce(amount_options, 0) amount_options,
            to_char(updated_at, 'DD/MM/YYYY HH24:MI') updated_at
       from jc.order_pack where user_id = $1 and pack_id = $2 order by id desc limit 1`, [uid, packId]);
  if (!o) return null;
  const lines = await q<Line>(
    `select opo.id opo_id, s.store_id, opo.operation_id, opo.no_order, r.id rep_link_id, r.repiquage_id,
            coalesce(r.price, 0) price, coalesce(r.quantity_store, 0) qs, coalesce(r.quantity_primary_area, 0) qp,
            coalesce(r.quantity_other_area, 0) qo
       from jc.order_pack_store s join jc.order_pack_operation opo on opo.order_pack_store_id = s.id
       left join jc.order_pack_operation_order_pack_repiquage x on x.order_pack_operation_id = opo.id
       left join jc.order_pack_repiquage r on r.id = x.order_pack_repiquage_id
      where s.order_pack_id = $1`, [o.id]);
  return { ...o, lines };
}

export type Delivery = { opo_id: number; type: number; delivery_point_id: number; quantity: number };
export async function getDeliveries(orderId: number) {
  return q<Delivery>(
    `select d.order_pack_operation_id opo_id, d.type, d.delivery_point_id, d.quantity
       from jc.order_pack_delivery d join jc.order_pack_operation opo on opo.id = d.order_pack_operation_id
      where opo.order_pack_id = $1`, [orderId]);
}

export type Billing = { company_id: number; amount: number };
export async function getBillings(orderId: number) {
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

export type Company = { id: number; name: string; code: string | null };
export async function getCompanies(uid: number) {
  return q<Company>(
    `select c.id, c.name, c.code from jc.companies c join jc.user_company uc on uc.company_id = c.id and uc.user_id = $1
      where c.is_active order by c.name`, [uid]);
}

// ------------------------------------------------------------------ règles
export const lineAmount = (op: Pick<Operation, "price_store" | "price_primary" | "price_complementary">, qs: number, qp: number, qo: number) =>
  Math.round((qs * op.price_store + qp * op.price_primary + qo * op.price_complementary) * 100) / 100;

/** Arrondi au colis supérieur, comme l'outil d'origine (rounded_by = « sup »). */
export const roundUp = (n: number, pack: number | null) => (pack && pack > 1 && n > 0 ? Math.ceil(n / pack) * pack : n);

export function stepStatus(order: Order | null, stores: Store[], ops: Operation[], deliveries: Delivery[], billings: Billing[]): Steps {
  if (!order) return { s1: false, s2: false, s3: false, validated: false };
  const s1 = order.no_order_all || stores.every((s) => ops.every((o) => order.lines.some((l) => l.store_id === s.id && l.operation_id === o.id)));
  const active = order.lines.filter((l) => !l.no_order && l.qs + l.qp + l.qo > 0);
  const sum = (opo: number, type: number) => deliveries.filter((d) => d.opo_id === opo && d.type === type).reduce((a, d) => a + d.quantity, 0);
  const s2 = s1 && active.every((l) => sum(l.opo_id, 1) === l.qs && sum(l.opo_id, 2) === l.qp && sum(l.opo_id, 3) === l.qo);
  const total = order.amount_repiquage + order.amount_options;
  const billed = billings.reduce((a, b) => a + b.amount, 0);
  const s3 = s1 && (total === 0 || Math.abs(billed - total) < 0.01);
  return { s1, s2, s3, validated: s1 && s2 && s3 && !order.is_draft };
}

/** Une étape est modifiable jusqu'à sa date butoir incluse (et tant que la campagne est ouverte). */
export function isOpen(pack: Pack, deadline: string | null) {
  const t = today();
  return pack.validity_start_date <= t && (deadline ?? pack.validity_end_date) >= t && pack.validity_end_date >= t;
}

/** Tout ce dont les écrans de commande ont besoin, en une fois. */
export async function loadOrderContext(uid: number, slug: string) {
  const pack = await getMemberPack(uid, slug);
  if (!pack) return null;
  const [ops, stores, order] = await Promise.all([getOperations(pack.id), getStores(uid), getOrder(uid, pack.id)]);
  const [deliveries, billings] = order ? await Promise.all([getDeliveries(order.id), getBillings(order.id)]) : [[], []];
  return { pack, ops, stores, order, deliveries, billings, steps: stepStatus(order, stores, ops, deliveries, billings) };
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
