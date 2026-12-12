import "server-only";
import { requireAdmin } from "./auth";
import { q, today } from "./jc";
import { getFollowup } from "./admin-followup";

export type DashPack = { id: number; name: string; slug: string; validity_start_date: string; validity_end_date: string;
  order_deadline: string | null; delivery_deadline: string | null; billing_deadline: string | null };

/** Quantité totale commandée (magasin + zones) sur une opération, hors refus. */
async function orderedQuantity(opId: number) {
  const [r] = await q<{ n: number | null }>(
    `select sum(coalesce(r.quantity_store,0) + coalesce(r.quantity_primary_area,0) + coalesce(r.quantity_other_area,0)) n
       from jc.order_pack o join jc.order_pack_store s on s.order_pack_id = o.id
       join jc.order_pack_operation opo on opo.order_pack_store_id = s.id
       join jc.order_pack_operation_order_pack_repiquage x on x.order_pack_operation_id = opo.id
       join jc.order_pack_repiquage r on r.id = x.order_pack_repiquage_id
      where opo.operation_id = $1 and not o.no_order_all and not opo.no_order`, [opId]);
  return Number(r?.n ?? 0);
}

export async function listDashPacks() {
  await requireAdmin();
  const packs = await q<DashPack>(
    `select id, name, slug, validity_start_date, validity_end_date, order_deadline, delivery_deadline, billing_deadline
       from jc.pack where pack_version = 3
      order by validity_start_date desc nulls last, id desc`);
  const t = today();
  // Campagnes affichées par défaut : en cours ET à venir (pas encore ouvertes), même sans opération.
  return { packs, current: packs.filter((p) => !p.validity_end_date || p.validity_end_date >= t).reverse(), today: t };
}

export async function getPackDashboard(pack: DashPack) {
  const ops = await q<{ id: number; slug: string; name: string; parent_id: number | null; image: string | null }>(
    `select o.id, o.slug, o.name, o.parent_id, o.image from jc.operation_packs op join jc.operations o on o.id = op.operation_id
      where op.pack_id = $1 order by op.is_master desc, o.id`, [pack.id]);
  return Promise.all(ops.map(async (op) => {
    const f = await getFollowup(op.slug, pack.id);
    const members = f?.members ?? [];
    const total = members.length;
    const isDone = (k: "s1" | "s2" | "s3") => members.filter((m) => m.order && !m.order.is_draft && (m.order.no_order_all || m.steps[k])).length;
    const qte = await orderedQuantity(op.id);
    const [stat] = await q<{ nb_copies_parent: number | null }>(`select nb_copies_parent from jc.statistics where operation_id = $1 order by id desc limit 1`, [op.id]);
    const n1 = op.parent_id ? await orderedQuantity(op.parent_id) : Number(stat?.nb_copies_parent ?? 0);
    // Projection : quantité actuelle extrapolée aux adhérents qui n'ont pas encore répondu.
    // (moyenne par adhérent ayant répondu, refus compris, × nombre d'adhérents ciblés)
    const answered = isDone("s1");
    const closed = !!pack.order_deadline && pack.order_deadline < today();
    const projection = closed ? qte : answered ? Math.round((qte / answered) * total) : 0;
    const byVersion = new Map<string, { qte: number; done: number; total: number }>();
    for (const m of members) {
      const v = byVersion.get(m.version ?? "Sans version") ?? { qte: 0, done: 0, total: 0 };
      v.total++; if (m.order && !m.order.is_draft && (m.order.no_order_all || m.steps.s1)) v.done++;
      v.qte += m.qs + m.qp + m.qo; byVersion.set(m.version ?? "Sans version", v);
    }
    return {
      op, total, s1: isDone("s1"), s2: isDone("s2"), s3: isDone("s3"), qte, n1, projection,
      versions: [...byVersion.entries()].map(([version, v]) => ({ version, ...v })).sort((a, b) => b.total - a.total),
    };
  }));
}
