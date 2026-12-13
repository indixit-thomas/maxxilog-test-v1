"use server";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { refresh } from "next/cache";
import { getMember } from "@/lib/member";
import { q, tx } from "@/lib/jc";
import { emailList, sendMessage } from "@/lib/messaging";
import { optionsContact } from "@/lib/mail-templates";
import { sendOrderRecap } from "@/lib/campaign-messages";
import {
  cadencedOp, complementaryEnabled, deliveryAmount, deliveryWeeks, getQuotes, pallets, getCompanies, getDeliveryChoices, getQuotas, getRepiquageTypes, getRepiquages, isClosed, lineAmount,
  loadOrderContext, noOrderVisible, roundPack,
} from "@/lib/commande";

/** E-mail « Récapitulatif Campagne » quand la commande vient d'être terminée : un échec d'envoi ne bloque jamais la commande. */
async function recap(uid: number, slug: string) {
  try { await sendOrderRecap(uid, slug); } catch (e) { console.error("Récapitulatif de commande :", e); }
}

/** Après un enregistrement réussi : message flash (lu par <Flash />) puis étape suivante, comme les redirections de l'original. */
async function go(st: NonNullable<StepState>): Promise<StepState> {
  if (st.ok) (await cookies()).set("flash", st.ok, { path: "/", maxAge: 60, sameSite: "lax" });
  if (st.next) redirect(st.next);
  refresh();
  return undefined;
}

export type StepState = { error?: string; errors?: string[]; ok?: string; next?: string; nextLabel?: string } | undefined;

const int = (v: FormDataEntryValue | null) => {
  const n = Number(String(v ?? "").replace(/\s/g, "") || 0);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : NaN;
};

async function ctx(slug: string) {
  const m = await getMember();
  const c = await loadOrderContext(m.jcUserId, slug);
  if (!c) redirect("/espace/campagnes");
  // Un administrateur qui agit pour l'adhérent peut reprendre une étape déjà validée, comme dans l'outil d'origine.
  const locked = (done: boolean) => (isClosed(c.pack) || done) && !m.asAdmin;
  return { m, locked, ...c };
}

// ------------------------------------------------------------------ étape 1 : repiquages et quantités
export async function saveStep1(slug: string, _: StepState, form: FormData): Promise<StepState> {
  const { m, locked, pack, ops, stores, order } = await ctx(slug);
  if (locked(!!order && !order.is_draft)) return { error: "Vos quantités sont déjà validées : elles ne peuvent plus être modifiées." };
  const draft = form.get("intent") === "draft";
  const cat = pack.operation_category;
  const storeIds = stores.map((s) => s.id);
  const [quotas, memberReps] = await Promise.all([getQuotas(ops, storeIds), getRepiquages(storeIds)]);
  const neutral = memberReps.find((r) => r.code === "NEUTRE")?.id ?? null;
  const withZp = Object.keys(quotas.zp).length > 0;
  const withQo = complementaryEnabled(ops);

  type Row = { s: (typeof stores)[number]; o: (typeof ops)[number]; noOrder: boolean; rep: number | null; qs: number; qp: number; qo: number; zp: number };
  const rows: Row[] = [];
  for (const s of stores)
    for (const o of ops) {
      const k = `${s.id}_${o.id}`;
      const zp = quotas.zp[k] ?? 0;
      const noOrder = form.get(`no_${k}`) === "on" && noOrderVisible(cat, quotas, s.id, ops);
      // Repiquage : neutre si l'opération n'en a pas, celui du siège s'il est imposé, sinon le choix de l'adhérent
      const rep = !o.has_repiquage ? neutral : o.from_hq ? o.hq_repiquage_id : Number(form.get(`rep_${k}`)) || null;
      if (rep && o.has_repiquage && !o.from_hq && !memberReps.some((r) => r.id === rep)) return { error: "Repiquage inconnu." };
      let qs = cat === "d" ? (quotas.asg[s.id] ?? 0) : int(form.get(`qs_${k}`));
      let qp = withZp && form.get(`zp_${k}`) === "on" ? zp : 0;
      let qo = withQo ? int(form.get(`qo_${k}`)) : 0;
      if (Number.isNaN(qs) || Number.isNaN(qo)) return { error: `Opération ${o.name} / Magasin ${s.name} : les quantités doivent être des nombres entiers positifs.` };
      if (noOrder) [qs, qp, qo] = [0, 0, 0];
      rows.push({ s, o, noOrder, rep, qs, qp, qo, zp });
    }

  const noOrderAll = rows.length > 0 && rows.every((r) => r.noOrder);
  if (!draft) {
    const errors = await checkStep1(cat, rows, quotas);
    if (errors.length) return { errors };
  }

  // Arrondi au colis (champ par champ), puis prix
  for (const r of rows) [r.qs, r.qp, r.qo] = [roundPack(r.qs, r.o), roundPack(r.qp, r.o), roundPack(r.qo, r.o)];
  const opTotal = (opId: number) => rows.filter((r) => r.o.id === opId && !r.noOrder).reduce((a, r) => a + r.qs + r.qp + r.qo, 0);
  const priced = rows.map((r) => ({ ...r, price: r.noOrder ? 0 : lineAmount(r.o, r.qs, r.qp, r.qo, opTotal(r.o.id)) }));
  const uid = m.jcUserId;

  await tx(async (c) => {
    const total = priced.reduce((a, r) => a + r.price, 0);
    let orderId = order?.id;
    if (!orderId) {
      const r = await c.query(
        `insert into jc.order_pack (user_id, pack_id, is_draft, cadenced_deliveries_refuse, no_order_all, created_by, updated_by, created_at, updated_at)
         values ($1, $2, true, false, false, $1, $1, jc.now_paris(), jc.now_paris()) returning id`, [uid, pack.id]);
      orderId = Number(r.rows[0].id);
    }
    await c.query(
      `update jc.order_pack set is_draft = $2, no_order_all = $3, amount_repiquage = $4, updated_by = $5, updated_at = jc.now_paris() where id = $1`,
      [orderId, draft, !draft && noOrderAll, Math.round(total * 100) / 100, uid]);
    for (const s of stores) {
      const mine = priced.filter((r) => r.s.id === s.id);
      const amount = Math.round(mine.reduce((a, r) => a + r.price, 0) * 100) / 100;
      let st = await c.query(`select id from jc.order_pack_store where order_pack_id = $1 and store_id = $2`, [orderId, s.id]);
      if (!st.rowCount) st = await c.query(
        `insert into jc.order_pack_store (order_pack_id, store_id, amount_repiquage, created_by, updated_by, created_at, updated_at)
         values ($1, $2, $3, $4, $4, jc.now_paris(), jc.now_paris()) returning id`, [orderId, s.id, amount, uid]);
      else await c.query(`update jc.order_pack_store set amount_repiquage = $2, updated_by = $3, updated_at = jc.now_paris() where id = $1`, [st.rows[0].id, amount, uid]);
      const storeLine = Number(st.rows[0].id);
      for (const r of mine) {
        let opo = await c.query(`select id from jc.order_pack_operation where order_pack_store_id = $1 and operation_id = $2`, [storeLine, r.o.id]);
        if (!opo.rowCount) opo = await c.query(
          `insert into jc.order_pack_operation (order_pack_id, operation_id, order_pack_store_id, no_order, has_primary_area_initial_quantity,
             initial_quantity_primary_area, created_by, updated_by, created_at, updated_at)
           values ($1, $2, $3, $4, $5, $6, $7, $7, jc.now_paris(), jc.now_paris()) returning id`, [orderId, r.o.id, storeLine, r.noOrder, r.zp > 0, r.zp || null, uid]);
        else await c.query(
          `update jc.order_pack_operation set no_order = $2, has_primary_area_initial_quantity = $3, initial_quantity_primary_area = $4,
             updated_by = $5, updated_at = jc.now_paris() where id = $1`, [opo.rows[0].id, r.noOrder, r.zp > 0, r.zp || null, uid]);
        const opoId = Number(opo.rows[0].id);
        const link = await c.query(`select order_pack_repiquage_id id from jc.order_pack_operation_order_pack_repiquage where order_pack_operation_id = $1`, [opoId]);
        const vals = [r.rep, r.price, r.noOrder ? null : r.qs, r.noOrder ? null : r.qp, r.noOrder ? null : r.qo, uid];
        if (link.rowCount)
          await c.query(
            `update jc.order_pack_repiquage set repiquage_id = $2, price = $3, quantity_store = $4, quantity_primary_area = $5, quantity_other_area = $6,
               updated_by = $7, updated_at = jc.now_paris() where id = $1`, [link.rows[0].id, ...vals]);
        else {
          const rep = await c.query(
            `insert into jc.order_pack_repiquage (repiquage_id, price, quantity_store, quantity_primary_area, quantity_other_area, created_by, updated_by, created_at, updated_at)
             values ($1, $2, $3, $4, $5, $6, $6, jc.now_paris(), jc.now_paris()) returning id`, vals);
          await c.query(`insert into jc.order_pack_operation_order_pack_repiquage values ($1, $2)`, [opoId, rep.rows[0].id]);
        }
      }
    }
  });

  if (draft) return go({ ok: "La commande est sauvegardée mais non validée.", next: "/espace/campagnes" });
  await recap(m.jcUserId, slug);
  refresh();
  return go(noOrderAll
    ? { ok: "La commande est prise en compte", next: `/espace/campagnes/${slug}/recapitulatif`, nextLabel: "Voir le récapitulatif" }
    : { ok: "La commande est prise en compte", next: `/espace/campagnes/${slug}/etape-2`, nextLabel: "Passer à l'étape 2" });
}

/** Contrôles de l'étape 1 (OrderPackValidator d'origine), sur les quantités saisies avant arrondi. */
async function checkStep1(
  cat: string | null,
  rows: { s: { id: number; name: string }; o: { id: number; name: string; has_repiquage: boolean; from_hq: boolean; is_order_not_mandatory: boolean; min_by_order: number | null; min_by_repiquage: number | null }; noOrder: boolean; rep: number | null; qs: number; qp: number; qo: number }[],
  quotas: { eng: Record<number, number>; asg: Record<number, number> },
) {
  const errors: string[] = [];
  const types = new Map((await getRepiquageTypes([...new Set(rows.map((r) => r.rep).filter((x): x is number => !!x))])).map((t) => [t.id, t]));
  const qty = (r: (typeof rows)[number]) => r.qs + r.qp + r.qo;
  const counted = rows.filter((r) => !r.noOrder && (cat === "c" || (r.rep && types.get(r.rep)?.min_checked)));
  const ops = [...new Map(rows.map((r) => [r.o.id, r.o])).values()];

  for (const o of ops) {
    const codes = new Set(rows.filter((r) => r.o.id === o.id && !r.noOrder && r.rep).map((r) => types.get(r.rep!)?.code));
    if (codes.has("NEUTRE") && codes.has("ADHERENT"))
      errors.push(`Opération ${o.name} : Attention, vous ne pouvez pas commander à la fois un Repiquage Magasin et un Repiquage Neutre. Merci de modifier vos choix.`);
    const opQty = counted.filter((r) => r.o.id === o.id).reduce((a, r) => a + qty(r), 0);
    if (cat === "a" && o.min_by_repiquage)
      for (const rep of new Set(counted.filter((r) => r.o.id === o.id).map((r) => r.rep!))) {
        const n = counted.filter((r) => r.o.id === o.id && r.rep === rep).reduce((a, r) => a + qty(r), 0);
        if (o.min_by_repiquage > n)
          errors.push(`Opération ${o.name} / Repiquage ${types.get(rep)?.name} : Attention, nombre d'exemplaires par repiquage insuffisant (min ${o.min_by_repiquage} ex.).`);
      }
    // En catégorie D, le minimum porte sur ce qui s'ajoute aux quantités affectées par le siège
    const extra = cat === "d" ? opQty - Object.values(quotas.asg).reduce((a, n) => a + n, 0) : opQty;
    if ((cat === "a" || cat === "d") && o.min_by_order && extra > 0 && o.min_by_order > extra)
      errors.push(`Opération ${o.name} : Attention, nombre total d'exemplaires commandés insuffisant (min ${o.min_by_order} ex.).`);
  }

  if (cat === "c" && Object.values(quotas.eng).some((n) => n > 0) && ops[0])
    for (const s of [...new Map(rows.map((r) => [r.s.id, r.s])).values()]) {
      const eng = quotas.eng[s.id] ?? 0;
      const total = rows.filter((r) => r.s.id === s.id && !r.noOrder).reduce((a, r) => a + qty(r), 0);
      if (eng > total)
        errors.push(`Opération ${ops[0].name} - Magasin ${s.name} : Attention, nombre total d'exemplaires commandés insuffisant (min ${eng} ex.).`);
    }

  for (const r of rows.filter((r) => !r.noOrder)) {
    if (!r.rep && r.o.has_repiquage && !r.o.from_hq)
      errors.push(`Opération ${r.o.name} / Magasin ${r.s.name} : Attention, veuillez sélectionner votre repiquage.`);
    if (qty(r) === 0)
      errors.push(r.o.is_order_not_mandatory
        ? `Opération ${r.o.name} / Magasin ${r.s.name} : Attention, veuillez renseigner vos quantités ou cocher la case Je ne souhaite pas commander.`
        : `Opération ${r.o.name} / Magasin ${r.s.name} : Attention, veuillez renseigner vos quantités.`);
  }
  return errors;
}

// ------------------------------------------------------------------ étape 2 : lieux de livraison
export async function saveStep2(slug: string, _: StepState, form: FormData): Promise<StepState> {
  const { m, locked, stores, ops, order, deliveries, steps } = await ctx(slug);
  if (!order || !steps.s1) return { error: "Validez d'abord vos quantités (étape 1)." };
  if (locked(deliveries.length > 0)) return { error: "Vos lieux de livraison sont déjà enregistrés : ils ne peuvent plus être modifiés." };
  const choices = await getDeliveryChoices(stores.map((s) => s.id));
  const rows: { opo: number; type: 1 | 2 | 3; point: number; qty: number }[] = [];
  const errors: string[] = [];
  for (const l of order.lines.filter((l) => !l.no_order)) {
    const label = `Opération ${ops.find((o) => o.id === l.operation_id)?.name} / Magasin ${stores.find((s) => s.id === l.store_id)?.name}`;
    for (const [type, qty] of [[1, l.qs], [2, l.qp], [3, l.qo]] as const) {
      if (!qty) continue;
      const point = Number(form.get(`d${type}_${l.opo_id}`));
      if (!choices[type].some((c) => c.id === point)) { errors.push(`${label} : veuillez choisir un lieu de livraison.`); continue; }
      rows.push({ opo: l.opo_id, type, point, qty });
    }
  }
  if (errors.length) return { errors };
  const companies = await getCompanies(m.jcUserId);
  await tx(async (c) => {
    await c.query(`delete from jc.order_pack_delivery where order_pack_operation_id in (select id from jc.order_pack_operation where order_pack_id = $1)`, [order.id]);
    for (const d of rows)
      await c.query(
        `insert into jc.order_pack_delivery (delivery_point_id, order_pack_operation_id, type, quantity, created_by, updated_by, created_at, updated_at)
         values ($1, $2, $3, $4, $5, $5, jc.now_paris(), jc.now_paris())`, [d.point, d.opo, d.type, d.qty, m.jcUserId]);
    // Une seule société : la facturation est enregistrée d'office (étape 3 de l'outil d'origine)
    if (companies.length === 1) {
      await c.query(`delete from jc.order_pack_billing where order_pack_id = $1`, [order.id]);
      await c.query(
        `insert into jc.order_pack_billing (order_pack_id, company_id, amount, created_by, updated_by, created_at, updated_at)
         values ($1, $2, $3, $4, $4, jc.now_paris(), jc.now_paris())`, [order.id, companies[0].id, order.amount_repiquage + order.amount_options, m.jcUserId]);
    }
    await c.query(`update jc.order_pack set updated_by = $2, updated_at = jc.now_paris() where id = $1`, [order.id, m.jcUserId]);
  });
  await recap(m.jcUserId, slug);
  refresh();
  return go(companies.length === 1
    ? { ok: "Les choix de livraison et de distribution sont pris en compte. La facturation est prise en compte.", ...afterBilling(slug, ops) }
    : { ok: "Les choix de livraison et de distribution sont pris en compte.", next: `/espace/campagnes/${slug}/etape-3`, nextLabel: "Passer à l'étape 3" });
}

// ------------------------------------------------------------------ étape 3 : facturation
export async function saveStep3(slug: string, _: StepState, form: FormData): Promise<StepState> {
  const { m, locked, ops, order, billings, steps } = await ctx(slug);
  if (!order || !steps.s1) return { error: "Validez d'abord vos quantités (étape 1)." };
  if (locked(billings.length > 0)) return { error: "Votre facturation est déjà enregistrée : elle ne peut plus être modifiée." };
  const companies = await getCompanies(m.jcUserId);
  const total = Math.round((order.amount_repiquage + order.amount_options) * 100);
  const rows = companies.map((c) => ({ company: c.id, cents: Math.round(Number(String(form.get(`b_${c.id}`) ?? "").replace(",", ".").replace(/\s/g, "") || 0) * 100) }));
  if (rows.some((r) => !Number.isFinite(r.cents) || r.cents < 0)) return { error: "Montant invalide." };
  const sum = rows.reduce((a, r) => a + r.cents, 0);
  if (sum < total) return { error: "Vous ne pouvez pas saisir une répartition des montants inférieure au budget global." };
  if (sum > total) return { error: "Vous ne pouvez pas saisir une répartition des montants supérieure au budget global." };
  await tx(async (c) => {
    await c.query(`delete from jc.order_pack_billing where order_pack_id = $1`, [order.id]);
    for (const r of rows)
      await c.query(
        `insert into jc.order_pack_billing (order_pack_id, company_id, amount, created_by, updated_by, created_at, updated_at)
         values ($1, $2, $3, $4, $4, jc.now_paris(), jc.now_paris())`, [order.id, r.company, r.cents / 100, m.jcUserId]);
    await c.query(`update jc.order_pack set updated_by = $2, updated_at = jc.now_paris() where id = $1`, [order.id, m.jcUserId]);
  });
  await recap(m.jcUserId, slug);
  refresh();
  return go({ ok: "La facturation est prise en compte.", ...afterBilling(slug, ops) });
}

type Ops = Parameters<typeof cadencedOp>[0];
/** Après l'étape 4 : l'étape 5 si une opération pose la question des options, sinon le récapitulatif. */
const afterCadence = (slug: string, ops: Ops) => ops.some((o) => o.has_contact)
  ? { next: `/espace/campagnes/${slug}/etape-5`, nextLabel: "Passer à l'étape 5" }
  : { next: `/espace/campagnes/${slug}/recapitulatif`, nextLabel: "Voir le récapitulatif" };
/** Après la facturation : l'étape 4 si une opération propose la livraison cadencée, sinon la suite. */
const afterBilling = (slug: string, ops: Ops) => cadencedOp(ops)
  ? { next: `/espace/campagnes/${slug}/etape-4`, nextLabel: "Passer à l'étape 4" }
  : afterCadence(slug, ops);

// ------------------------------------------------------------------ étape 4 : livraison cadencée
async function ctx4(slug: string) {
  const c = await ctx(slug);
  const op = cadencedOp(c.ops);
  if (!c.order || !c.steps.s1 || !op || c.order.no_order_all) return { ...c, op: null, lines: [] };
  // Magasins concernés : ceux qui commandent l'opération en livraison magasin
  const lines = c.order.lines.filter((l) => l.operation_id === op.id && !l.no_order && l.qs > 0);
  return { ...c, op, lines };
}

/** 4a : choix des points de vente qui veulent la livraison cadencée, ou refus. */
export async function saveStep4(slug: string, _: StepState, form: FormData): Promise<StepState> {
  const { m, locked, order, steps, cadences, op, lines, ops } = await ctx4(slug);
  if (!order || !op) return { error: "Cette étape ne concerne pas votre commande." };
  if (locked(steps.s4 || cadences.length > 0)) return { error: "Vos choix de livraison cadencée sont déjà enregistrés." };
  const refuse = form.get("intent") === "refuse";
  const chosen = new Set(lines.filter((l) => form.get(`act_${l.opo_id}`) === "on").map((l) => l.opo_id));
  if (!refuse && chosen.size === 0) return { error: "Cochez au moins un point de vente, ou cliquez sur « Refuser et terminer »." };
  await tx(async (c) => {
    const mine = `select id from jc.order_pack_cadenced_deliveries
                   where order_pack_operation_id in (select id from jc.order_pack_operation where order_pack_id = $1)`;
    await c.query(`delete from jc.order_pack_cadenced_delivery where order_pack_cadenced_deliveries_id in (${mine})`, [order.id]);
    await c.query(`delete from jc.order_pack_cadenced_deliveries where id in (${mine})`, [order.id]);
    if (!refuse)
      for (const l of lines)
        await c.query(
          `insert into jc.order_pack_cadenced_deliveries (order_pack_operation_id, activate_cadenced_deliveries, created_by, updated_by, created_at, updated_at)
           values ($1, $2, $3, $3, jc.now_paris(), jc.now_paris())`, [l.opo_id, chosen.has(l.opo_id), m.jcUserId]);
    await c.query(
      `update jc.order_pack set cadenced_deliveries_refuse = $2, cadenced_delivery_total_amount = 0, updated_by = $3, updated_at = jc.now_paris() where id = $1`,
      [order.id, refuse, m.jcUserId]);
  });
  await recap(m.jcUserId, slug);
  refresh();
  return go(refuse
    ? { ok: "Le refus de livraison cadencée est pris en compte.", ...afterCadence(slug, ops) }
    : { ok: "Les choix pour le devis transport sont pris en compte." });
}

/** 4b : semaines et palettes de chaque point de vente ; le total des palettes doit correspondre à la quantité commandée. */
export async function saveStep4Plan(slug: string, _: StepState, form: FormData): Promise<StepState> {
  const { m, locked, order, steps, cadences, op, lines, stores, ops } = await ctx4(slug);
  if (!order || !op) return { error: "Cette étape ne concerne pas votre commande." };
  if (locked(steps.s4)) return { error: "Vos livraisons cadencées sont déjà enregistrées." };
  const active = cadences.filter((c) => c.active);
  if (!active.length) return { error: "Choisissez d'abord les points de vente concernés." };
  const weeks = deliveryWeeks(op), firstWeek = weeks[0]?.week ?? 0;
  const quotes = await getQuotes(active.map((c) => c.store_id));
  const errors: string[] = [];
  const plan = active.map((c) => {
    const store = stores.find((s) => s.id === c.store_id)?.name ?? "";
    const need = pallets(lines.filter((l) => l.opo_id === c.opo_id).reduce((a, l) => a + l.qs, 0), op);
    const rows: { week: number; quantity: number; amount: number }[] = [];
    weeks.forEach((_w, i) => {
      const quantity = int(form.get(`n_${c.opo_id}_${i}`)), week = Number(form.get(`w_${c.opo_id}_${i}`));
      if (!quantity) return;
      if (Number.isNaN(quantity) || !weeks.some((w) => w.week === week)) { errors.push(`Point de vente ${store} : veuillez choisir une semaine pour chaque livraison.`); return; }
      rows.push({ week, quantity, amount: deliveryAmount(quotes[c.store_id], quantity, week, firstWeek) });
    });
    if (rows.reduce((a, r) => a + r.quantity, 0) !== need) errors.push(`Point de vente ${store} : La quantité de palettes saisie est incorrecte (${need} palette(s) à répartir).`);
    return { c, rows };
  });
  if (errors.length) return { errors: [...new Set(errors)] };
  const total = plan.reduce((a, p) => a + p.rows.reduce((b, r) => b + r.amount, 0), 0);
  await tx(async (c) => {
    for (const p of plan) {
      const [{ id }] = (await c.query<{ id: number }>(
        `select id from jc.order_pack_cadenced_deliveries where order_pack_operation_id = $1 and activate_cadenced_deliveries order by id limit 1`, [p.c.opo_id])).rows;
      await c.query(`delete from jc.order_pack_cadenced_delivery where order_pack_cadenced_deliveries_id = $1`, [id]);
      for (const r of p.rows)
        await c.query(
          `insert into jc.order_pack_cadenced_delivery (order_pack_cadenced_deliveries_id, week, quantity, amount, created_by, updated_by, created_at, updated_at)
           values ($1, $2, $3, $4, $5, $5, jc.now_paris(), jc.now_paris())`, [id, r.week, r.quantity, r.amount, m.jcUserId]);
    }
    await c.query(`update jc.order_pack set cadenced_delivery_total_amount = $2, updated_by = $3, updated_at = jc.now_paris() where id = $1`, [order.id, total, m.jcUserId]);
  });
  await recap(m.jcUserId, slug);
  refresh();
  return go({ ok: "Les choix de livraisons cadencées sont pris en compte.", ...afterCadence(slug, ops) });
}

// ------------------------------------------------------------------ étape 5 : options Carte Magique
/** Oui / Non : l'adhérent veut-il être contacté par le Service Carte Magique pour les options de la campagne ?
 *  Comme l'outil d'origine, le service est prévenu à la première réponse si elle est « Oui », puis à chaque modification. */
export async function saveStep5(slug: string, _: StepState, form: FormData): Promise<StepState> {
  const { m, locked, pack, ops, order, steps } = await ctx(slug);
  if (!order || !steps.s1 || order.no_order_all || !ops.some((o) => o.has_contact)) return { error: "Cette étape ne concerne pas votre commande." };
  if (locked(order.contact_at !== null)) return { error: "Votre choix pour les options est déjà enregistré." };
  const v = form.get("contact");
  if (v !== "1" && v !== "0") return { error: "Veuillez indiquer si vous souhaitez être contacté." };
  const wanted = v === "1", edit = order.contact_at !== null;
  await q(`update jc.order_pack set contact_required = $2, contact_required_at = jc.now_paris(), updated_by = $3, updated_at = jc.now_paris() where id = $1`,
    [order.id, wanted, m.jcUserId]);
  const to = emailList(process.env.OPTIONS_EMAIL_TO);
  if (to.length && (edit || wanted)) {
    try {
      const [u] = await q<{ civility: string | null; name: string; surnames: string | null; code: string | null }>(
        `select c.short_label civility, u.name, u.surnames, u.adherent_code code from jc."user" u left join jc.civility c on c.id = u.civility_id where u.id = $1`, [m.jcUserId]);
      const msg = optionsContact({ pack: pack.name, person: u, wanted, edit });
      await sendMessage({ email: to.join(","), cc: emailList(process.env.OPTIONS_EMAIL_CC), ...msg, userId: m.jcUserId, orderId: order.id });
    } catch (e) { console.error("Avis Service Carte Magique :", e); }
  }
  await recap(m.jcUserId, slug);
  refresh();
  return go({ ok: "Les options sont prises en compte.", next: `/espace/campagnes/${slug}/recapitulatif`, nextLabel: "Voir le récapitulatif" });
}
