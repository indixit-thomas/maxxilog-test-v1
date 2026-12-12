"use server";
import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import type { PoolClient } from "pg";
import { getMember } from "@/lib/member";
import { q, tx } from "@/lib/jc";
import { sendOrderConfirmation } from "@/lib/campaign-messages";
import { isOpen, lineAmount, loadOrderContext, roundUp } from "@/lib/commande";

export type StepState = { error?: string; ok?: string; notes?: string[] } | undefined;

const int = (v: FormDataEntryValue | null) => {
  const n = Number(String(v ?? "").replace(/\s/g, "") || 0);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : NaN;
};

async function ctx(slug: string) {
  const m = await getMember();
  const c = await loadOrderContext(m.jcUserId, slug);
  if (!c) redirect("/espace/campagnes");
  return { m, ...c };
}

async function ensureOrder(c: PoolClient, uid: number, packId: number, existing: number | undefined) {
  if (existing) return existing;
  const r = await c.query(
    `insert into jc.order_pack (user_id, pack_id, is_draft, cadenced_deliveries_refuse, no_order_all, type_pack,
       amount_repiquage, amount_options, created_by, updated_by, created_at, updated_at)
     values ($1, $2, true, false, false, 3, 0, 0, $1, $1, now(), now()) returning id`, [uid, packId]);
  return Number(r.rows[0].id);
}

// ------------------------------------------------------------------ étape 1
export async function saveStep1(slug: string, _: StepState, form: FormData): Promise<StepState> {
  const { m, pack, ops, stores, order } = await ctx(slug);
  if (!isOpen(pack, pack.order_deadline)) return { error: "La date butoir de l'étape 1 est dépassée." };
  const noOrderAll = form.get("no_order_all") === "on";
  const notes: string[] = [];
  type Row = { storeId: number; opId: number; noOrder: boolean; rep: number | null; qs: number; qp: number; qo: number; price: number };
  const rows: Row[] = [];

  if (!noOrderAll) {
    for (const s of stores)
      for (const o of ops) {
        const k = `${s.id}_${o.id}`;
        const noOrder = form.get(`no_${k}`) === "on";
        if (noOrder) { rows.push({ storeId: s.id, opId: o.id, noOrder, rep: null, qs: 0, qp: 0, qo: 0, price: 0 }); continue; }
        let qs = int(form.get(`qs_${k}`)), qp = o.has_primary ? int(form.get(`qp_${k}`)) : 0, qo = o.has_complementary ? int(form.get(`qo_${k}`)) : 0;
        if ([qs, qp, qo].some(Number.isNaN)) return { error: `${s.name} – ${o.name} : les quantités doivent être des nombres entiers positifs.` };
        if (qs + qp + qo === 0) return { error: `${s.name} – ${o.name} : saisissez une quantité, ou cochez « Pas de commande ».` };
        const [rs, rp, ro] = [roundUp(qs, o.nb_by_package), roundUp(qp, o.nb_by_package), roundUp(qo, o.nb_by_package)];
        if (rs !== qs || rp !== qp || ro !== qo)
          notes.push(`${s.name} – ${o.name} : quantités arrondies au colis de ${o.nb_by_package} exemplaires.`);
        [qs, qp, qo] = [rs, rp, ro];
        const rep = Number(form.get(`rep_${k}`)) || null;
        if (o.has_repiquage && !rep) return { error: `${s.name} – ${o.name} : choisissez un repiquage.` };
        if (o.min_by_order && qs + qp + qo < o.min_by_order)
          return { error: `${s.name} – ${o.name} : le minimum de commande est de ${o.min_by_order} exemplaires.` };
        rows.push({ storeId: s.id, opId: o.id, noOrder, rep, qs, qp, qo, price: lineAmount(o, qs, qp, qo) });
      }
  }

  const uid = m.jcUserId;
  await tx(async (c) => {
    const orderId = await ensureOrder(c, uid, pack.id, order?.id);
    const total = rows.reduce((a, r) => a + r.price, 0);
    await c.query(
      `update jc.order_pack set no_order_all = $2, amount_repiquage = $3, amount_options = 0, is_draft = true, updated_by = $4, updated_at = now() where id = $1`,
      [orderId, noOrderAll, Math.round(total * 100) / 100, uid]);
    if (noOrderAll) {
      // Plus aucune ligne : on retire quantités, livraisons et facturation
      await c.query(`delete from jc.order_pack_billing where order_pack_id = $1`, [orderId]);
      await c.query(`delete from jc.order_pack_delivery where order_pack_operation_id in (select id from jc.order_pack_operation where order_pack_id = $1)`, [orderId]);
      await c.query(`update jc.order_pack_operation set no_order = true, updated_at = now() where order_pack_id = $1`, [orderId]);
      return;
    }
    for (const s of stores) {
      const mine = rows.filter((r) => r.storeId === s.id);
      const amount = Math.round(mine.reduce((a, r) => a + r.price, 0) * 100) / 100;
      let ops_ = await c.query(`select id from jc.order_pack_store where order_pack_id = $1 and store_id = $2`, [orderId, s.id]);
      if (!ops_.rowCount) ops_ = await c.query(
        `insert into jc.order_pack_store (order_pack_id, store_id, amount_repiquage, amount_options, created_by, updated_by, created_at, updated_at)
         values ($1, $2, $3, 0, $4, $4, now(), now()) returning id`, [orderId, s.id, amount, uid]);
      else await c.query(`update jc.order_pack_store set amount_repiquage = $2, updated_by = $3, updated_at = now() where id = $1`, [ops_.rows[0].id, amount, uid]);
      const storeLine = Number(ops_.rows[0].id);
      for (const r of mine) {
        let opo = await c.query(`select id from jc.order_pack_operation where order_pack_store_id = $1 and operation_id = $2`, [storeLine, r.opId]);
        if (!opo.rowCount) opo = await c.query(
          `insert into jc.order_pack_operation (order_pack_id, operation_id, order_pack_store_id, no_order, has_primary_area_initial_quantity, created_by, updated_by, created_at, updated_at)
           values ($1, $2, $3, $4, false, $5, $5, now(), now()) returning id`, [orderId, r.opId, storeLine, r.noOrder, uid]);
        else await c.query(`update jc.order_pack_operation set no_order = $2, updated_by = $3, updated_at = now() where id = $1`, [opo.rows[0].id, r.noOrder, uid]);
        const opoId = Number(opo.rows[0].id);
        const link = await c.query(`select order_pack_repiquage_id id from jc.order_pack_operation_order_pack_repiquage where order_pack_operation_id = $1`, [opoId]);
        if (r.noOrder) {
          await c.query(`delete from jc.order_pack_delivery where order_pack_operation_id = $1`, [opoId]);
          if (link.rowCount) {
            await c.query(`delete from jc.order_pack_operation_order_pack_repiquage where order_pack_operation_id = $1`, [opoId]);
            await c.query(`delete from jc.order_pack_repiquage where id = $1`, [link.rows[0].id]);
          }
        } else if (link.rowCount) {
          await c.query(
            `update jc.order_pack_repiquage set repiquage_id = $2, price = $3, quantity_store = $4, quantity_primary_area = $5, quantity_other_area = $6,
               updated_by = $7, updated_at = now() where id = $1`, [link.rows[0].id, r.rep, r.price, r.qs, r.qp, r.qo, uid]);
        } else {
          const rep = await c.query(
            `insert into jc.order_pack_repiquage (repiquage_id, price, quantity_store, quantity_primary_area, quantity_other_area, created_by, updated_by, created_at, updated_at)
             values ($1, $2, $3, $4, $5, $6, $6, now(), now()) returning id`, [r.rep, r.price, r.qs, r.qp, r.qo, uid]);
          await c.query(`insert into jc.order_pack_operation_order_pack_repiquage values ($1, $2)`, [opoId, rep.rows[0].id]);
        }
      }
    }
  });
  refresh();
  return { ok: "Étape 1 enregistrée.", notes };
}

// ------------------------------------------------------------------ étape 2
export async function saveStep2(slug: string, _: StepState, form: FormData): Promise<StepState> {
  const { m, pack, stores, ops, order } = await ctx(slug);
  if (!order) return { error: "Commencez par l'étape 1." };
  if (!isOpen(pack, pack.delivery_deadline)) return { error: "La date butoir de l'étape 2 est dépassée." };
  const inserts: { opo: number; type: number; point: number; qty: number }[] = [];
  for (const l of order.lines.filter((l) => !l.no_order && l.qs + l.qp + l.qo > 0)) {
    const label = `${stores.find((s) => s.id === l.store_id)?.name} – ${ops.find((o) => o.id === l.operation_id)?.name}`;
    // Quantité magasin : répartie entre les lieux de livraison de l'adhérent
    let sum = 0;
    for (const [k, v] of form.entries()) {
      const mt = k.match(/^d1_(\d+)_(\d+)$/);
      if (!mt || Number(mt[1]) !== l.opo_id) continue;
      const qty = int(v);
      if (Number.isNaN(qty)) return { error: `${label} : quantité invalide.` };
      if (qty > 0) { inserts.push({ opo: l.opo_id, type: 1, point: Number(mt[2]), qty }); sum += qty; }
    }
    if (sum !== l.qs) return { error: `${label} : vous avez réparti ${sum} exemplaires sur ${l.qs} commandés en magasin.` };
    for (const [type, qty] of [[2, l.qp], [3, l.qo]] as const) {
      if (!qty) continue;
      const point = Number(form.get(`d${type}_${l.opo_id}`));
      if (!point) return { error: `${label} : choisissez le distributeur pour la ${type === 2 ? "zone primaire" : "zone complémentaire"}.` };
      inserts.push({ opo: l.opo_id, type, point, qty });
    }
  }
  await tx(async (c) => {
    await c.query(`delete from jc.order_pack_delivery where order_pack_operation_id in (select id from jc.order_pack_operation where order_pack_id = $1)`, [order.id]);
    for (const d of inserts)
      await c.query(
        `insert into jc.order_pack_delivery (delivery_point_id, order_pack_operation_id, type, quantity, created_by, updated_by, created_at, updated_at)
         values ($1, $2, $3, $4, $5, $5, now(), now())`, [d.point, d.opo, d.type, d.qty, m.jcUserId]);
    await c.query(`update jc.order_pack set updated_by = $2, updated_at = now() where id = $1`, [order.id, m.jcUserId]);
  });
  refresh();
  return { ok: "Étape 2 enregistrée." };
}

// ------------------------------------------------------------------ étape 3
export async function saveStep3(slug: string, _: StepState, form: FormData): Promise<StepState> {
  const { m, pack, order } = await ctx(slug);
  if (!order) return { error: "Commencez par l'étape 1." };
  if (!isOpen(pack, pack.billing_deadline)) return { error: "La date butoir de l'étape 3 est dépassée." };
  const total = order.amount_repiquage + order.amount_options;
  const rows: { company: number; amount: number }[] = [];
  for (const [k, v] of form.entries()) {
    const mt = k.match(/^b_(\d+)$/);
    if (!mt) continue;
    const amount = Math.round(Number(String(v).replace(",", ".").replace(/\s/g, "") || 0) * 100) / 100;
    if (!Number.isFinite(amount) || amount < 0) return { error: "Montant invalide." };
    if (amount > 0) rows.push({ company: Number(mt[1]), amount });
  }
  const sum = rows.reduce((a, r) => a + r.amount, 0);
  if (Math.abs(sum - total) >= 0.01)
    return { error: `La répartition (${sum.toFixed(2)} €) doit être égale au montant de la commande (${total.toFixed(2)} €).` };
  await tx(async (c) => {
    await c.query(`delete from jc.order_pack_billing where order_pack_id = $1`, [order.id]);
    for (const r of rows)
      await c.query(
        `insert into jc.order_pack_billing (order_pack_id, company_id, amount, created_by, updated_by, created_at, updated_at)
         values ($1, $2, $3, $4, $4, now(), now())`, [order.id, r.company, r.amount, m.jcUserId]);
    await c.query(`update jc.order_pack set updated_by = $2, updated_at = now() where id = $1`, [order.id, m.jcUserId]);
  });
  refresh();
  return { ok: "Étape 3 enregistrée." };
}

// ------------------------------------------------------------------ validation
export async function validateOrder(slug: string, _: StepState): Promise<StepState> {
  const { m, pack, order, steps } = await ctx(slug);
  if (!order || !steps.s1 || !steps.s2 || !steps.s3) return { error: "Terminez les étapes 1, 2 et 3 avant de valider." };
  if (!isOpen(pack, pack.order_deadline)) return { error: "La campagne n'est plus ouverte aux commandes." };
  await tx((c) => c.query(`update jc.order_pack set is_draft = false, updated_by = $2, updated_at = now() where id = $1`, [order.id, m.jcUserId]));
  // E-mail (et SMS) de confirmation : un échec d'envoi ne doit jamais bloquer la validation
  let mailNote = "";
  try {
    const [prev] = await q(`select 1 from jc.sender_log where orders_id = $1 and subject like '%Confirmation de%commande%' and succes limit 1`, [order.id]);
    const r = await sendOrderConfirmation(m.jcUserId, slug, !!prev);
    if (r && (r.email === "envoye" || r.email === "simule")) mailNote = " Un e-mail de confirmation vous a été envoyé.";
  } catch (e) {
    console.error("Confirmation de commande :", e);
  }
  refresh();
  return { ok: `Votre commande est validée.${mailNote}` };
}
