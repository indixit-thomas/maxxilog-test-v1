import "server-only";
import { requireAdmin } from "./auth";
import { q } from "./jc";
import { IMAGE_SQL } from "./visuals";
import { cadencedOp, getOperations, stepStatus, type Billing, type Cadence, type Delivery, type Line, type Order, type Pack, type Steps, type Store } from "./commande";

export type MemberFollowup = {
  user_id: number; civility: string | null; civility_label: string | null; name: string; surnames: string; code: string; email: string | null; phone: string | null; mobile: string | null; version: string | null;
  /** coordonnées à utiliser pour les messages, selon les préférences de l'adhérent */
  contact: { email: string | null; sms: string | null };
  stores: string; pack_slug: string;
  deliveries: (Delivery & { point: string; op: string })[]; billings: (Billing & { company: string })[]; order: Order | null; steps: Steps;
  cadences: (Cadence & { store: string })[];
  /** quantités et montant de l'opération suivie */
  qs: number; qp: number; qo: number; amount: number; updated_at: string | null;
  /** lignes de commande (magasin × opération de la campagne), comme le tableau de l'étape 1 d'origine */
  lines: { store: string; op: string; qs: number; qp: number; qo: number }[];
};

/** Statut de l'étape 1 (écran « Commandes et relances »). */
export function status1(m: MemberFollowup) {
  if (!m.order) return "Non commencé";
  if (m.order.no_order_all) return "Refus";
  return m.steps.s1 && !m.order.is_draft ? "Ordres passés" : "En cours";
}

/** Statut d'une étape sur l'écran « Étape 6 : Récapitulatif ». */
export function stepLabel(m: MemberFollowup, done: boolean) {
  if (!m.order) return "En attente";
  if (m.order.no_order_all) return "Pas de commande";
  if (!done) return "En attente";
  return m.order.is_draft ? "Brouillon" : "Ordres passés";
}

/** Suivi d'une opération : pour chaque adhérent ciblé, état de sa commande sur la campagne. */
export async function getFollowup(slug: string, packId?: number) {
  await requireAdmin();
  return loadFollowup(slug, packId);
}

/** Même chose sans contrôle d'accès : réservé aux traitements serveur (relances automatiques). */
export async function loadFollowup(slug: string, packId?: number) {
  const [op] = await q<{ id: number; name: string; slug: string; image: string | null }>(`select o.id, o.name, o.slug, ${IMAGE_SQL()} from jc.operations o where o.slug = $1`, [slug]);
  if (!op) return null;
  const [pack] = await q<Pack>(
    `select p.id, p.name, p.slug, p.description, p.description_step1, p.validity_start_date, p.validity_end_date, p.order_deadline,
            p.delivery_deadline, p.billing_deadline, p.operation_category, p.cadenced_deliveries_deadline
       from jc.pack p join jc.operation_packs op on op.pack_id = p.id where op.operation_id = $1 and ($2::bigint is null or p.id = $2)
      order by p.id desc limit 1`, [op.id, packId ?? null]);
  if (!pack) return { op, pack: null, members: [] as MemberFollowup[], ops: [] as { id: number; name: string; image: string | null }[], has4: false, has5: false };

  const ops = await getOperations(pack.id);
  const members = await q<{ id: number; civility: string | null; civility_label: string | null; name: string; surnames: string; code: string; email: string | null; phone: string | null; mobile: string | null; version: string | null; c_email: string | null; c_sms: string | null }>(
    `select u.id, c.short_label civility, c.label civility_label, u.name, u.surnames, u.adherent_code code, u.email, u.phone_number phone, u.cellphone mobile, cv.name version,
            case when u.accept_email then coalesce(nullif(trim(u.preferred_email), ''), nullif(trim(u.email), '')) end c_email,
            case when u.accept_sms then coalesce(nullif(trim(u.preferred_sms), ''), nullif(trim(u.cellphone), '')) end c_sms
       from jc.pack_user pu join jc."user" u on u.id = pu.user_id left join jc.catalog_version cv on cv.id = u.catalog_version_id
       left join jc.civility c on c.id = u.civility_id where pu.pack_id = $1 order by u.name, u.surnames`, [pack.id]);
  const stores = await q<Store & { user_id: number; zip_code: string | null }>(
    `select uc.user_id, s.id, s.code, s.name, s.city, s.company_id, s.zip_code from jc.stores s join jc.user_company uc on uc.company_id = s.company_id
      where s.is_active and uc.user_id = any($1::bigint[]) order by s.name`, [members.map((m) => m.id)]);
  const orders = await q<Omit<Order, "lines"> & { user_id: number }>(
    `select distinct on (user_id) id, user_id, is_draft, no_order_all, coalesce(amount_repiquage, 0) amount_repiquage,
            coalesce(amount_options, 0) amount_options, to_char(updated_at, 'DD/MM/YYYY HH24:MI') updated_at,
            coalesce(cadenced_deliveries_refuse, false) cad_refuse, coalesce(cadenced_delivery_total_amount, 0) cad_total,
            case when contact_required_at is null then null else coalesce(contact_required, false) end contact_required,
            to_char(contact_required_at, 'DD/MM/YYYY HH24:MI') contact_at
       from jc.order_pack where pack_id = $1 order by user_id, id desc`, [pack.id]);
  const orderIds = orders.map((o) => o.id);
  const lines = await q<Line & { order_id: number }>(
    `select s.order_pack_id order_id, opo.id opo_id, s.store_id, opo.operation_id, opo.no_order, r.id rep_link_id, r.repiquage_id,
            coalesce(r.price, 0) price, coalesce(r.quantity_store, 0) qs, coalesce(r.quantity_primary_area, 0) qp, coalesce(r.quantity_other_area, 0) qo
       from jc.order_pack_store s join jc.order_pack_operation opo on opo.order_pack_store_id = s.id
       left join jc.order_pack_operation_order_pack_repiquage x on x.order_pack_operation_id = opo.id
       left join jc.order_pack_repiquage r on r.id = x.order_pack_repiquage_id where s.order_pack_id = any($1::bigint[])`, [orderIds]);
  const deliveries = await q<Delivery & { order_id: number; point: string; op: string }>(
    `select s.order_pack_id order_id, d.order_pack_operation_id opo_id, d.type, d.delivery_point_id, d.quantity,
            concat_ws(' - ', dp.name, dp.city) point, o.slug op
       from jc.order_pack_delivery d join jc.order_pack_operation opo on opo.id = d.order_pack_operation_id
       join jc.order_pack_store s on s.id = opo.order_pack_store_id join jc.operations o on o.id = opo.operation_id
       left join jc.delivery_points dp on dp.id = d.delivery_point_id where s.order_pack_id = any($1::bigint[])`, [orderIds]);
  const billings = await q<Billing & { order_id: number; company: string }>(
    `select b.order_pack_id order_id, b.company_id, b.amount, c.name company from jc.order_pack_billing b join jc.companies c on c.id = b.company_id
      where b.order_pack_id = any($1::bigint[])`, [orderIds]);

  const cadences = await q<Cadence & { order_id: number; store: string }>(
    `select opo.order_pack_id order_id, cds.order_pack_operation_id opo_id, s.store_id, st.name store, cds.activate_cadenced_deliveries active,
            coalesce((select json_agg(json_build_object('week', cd.week, 'quantity', cd.quantity, 'amount', coalesce(cd.amount, 0)) order by cd.id)
                        from jc.order_pack_cadenced_delivery cd where cd.order_pack_cadenced_deliveries_id = cds.id), '[]') "rows"
       from jc.order_pack_cadenced_deliveries cds join jc.order_pack_operation opo on opo.id = cds.order_pack_operation_id
       join jc.order_pack_store s on s.id = opo.order_pack_store_id join jc.stores st on st.id = s.store_id
      where opo.order_pack_id = any($1::bigint[]) order by cds.id`, [orderIds]);
  const has4 = cadencedOp(ops) !== null, has5 = ops.some((o) => o.has_contact);

  const rows: MemberFollowup[] = members.map((m) => {
    const o = orders.find((x) => x.user_id === m.id);
    const order: Order | null = o ? { ...o, lines: lines.filter((l) => l.order_id === o.id) } : null;
    const myStores = stores.filter((s) => s.user_id === m.id);
    const myDel = deliveries.filter((d) => d.order_id === o?.id), myBill = billings.filter((b) => b.order_id === o?.id);
    const myCad = cadences.filter((c) => c.order_id === o?.id);
    const steps = stepStatus(order, myDel, myBill, has4, myCad, has5);
    const label = (id: number) => { const s = myStores.find((x) => x.id === id) ?? stores.find((x) => x.id === id); return s ? `${s.name}${s.zip_code ? ` (${s.zip_code.padStart(5, "0").slice(0, 2)})` : ""}` : `Magasin n° ${id}`; };
    const myLines = (order?.lines ?? []).filter((l) => !l.no_order).map((l) => ({ store: label(l.store_id), op: ops.find((x) => x.id === l.operation_id)?.name ?? "", qs: l.qs, qp: l.qp, qo: l.qo }));
    const mine = order?.lines.filter((l) => l.operation_id === op.id && !l.no_order) ?? [];
    return {
      user_id: m.id, civility: m.civility, civility_label: m.civility_label, name: m.name, surnames: m.surnames, code: m.code, email: m.email, phone: m.phone, mobile: m.mobile, version: m.version,
      contact: { email: m.c_email, sms: m.c_sms }, pack_slug: pack.slug, deliveries: myDel, billings: myBill, cadences: myCad,
      stores: myStores.map((s) => `${s.name}${s.zip_code ? ` (${s.zip_code.slice(0, 2)})` : ""}`).join(", "),
      order, steps, updated_at: o?.updated_at ?? null, lines: myLines,
      qs: mine.reduce((a, l) => a + l.qs, 0), qp: mine.reduce((a, l) => a + l.qp, 0), qo: mine.reduce((a, l) => a + l.qo, 0),
      amount: Math.round(mine.reduce((a, l) => a + l.price, 0) * 100) / 100,
    };
  });
  return { op, pack, members: rows, ops: ops.map((o) => ({ id: o.id, name: o.name, image: o.image })), has4, has5 };
}
