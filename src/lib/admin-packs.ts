import "server-only";
import { requireAdmin } from "./auth";
import { q, today } from "./jc";

export type PackRow = {
  id: number; name: string; slug: string; operation_category: string | null; description: string | null; description_step1: string | null;
  validity_start_date: string | null; order_deadline: string | null; delivery_deadline: string | null; billing_deadline: string | null;
  cadenced_deliveries_deadline: string | null; options_deadline: string | null; validity_end_date: string | null; is_survey_enabled: boolean;
};

export async function getPack(id: number) {
  await requireAdmin();
  const [p] = await q<PackRow>(
    `select id, name, slug, operation_category, description, description_step1, validity_start_date, order_deadline, delivery_deadline,
            billing_deadline, cadenced_deliveries_deadline, options_deadline, validity_end_date, coalesce(is_survey_enabled, false) is_survey_enabled
       from jc.pack where id = $1`, [id]);
  return p ?? null;
}

export type PackListRow = { id: number; name: string; slug: string; operation_category: string | null; pack_version: number;
  validity_start_date: string; validity_end_date: string; ops: { id: number; slug: string; name: string }[]; orders: number; validated: number; members: number };

export async function listAdminPacks() {
  await requireAdmin();
  const rows = await q<PackListRow>(
    `select p.id, p.name, p.slug, p.operation_category, p.pack_version, p.validity_start_date, p.validity_end_date,
            coalesce((select json_agg(json_build_object('id', o.id, 'slug', o.slug, 'name', o.name) order by op.is_master desc, o.id)
                        from jc.operation_packs op join jc.operations o on o.id = op.operation_id where op.pack_id = p.id), '[]') ops,
            (select count(*) from jc.order_pack o where o.pack_id = p.id) orders,
            (select count(*) from jc.order_pack o where o.pack_id = p.id and not o.is_draft) validated,
            (select count(*) from jc.pack_user pu where pu.pack_id = p.id) members
       from jc.pack p order by p.validity_start_date desc nulls last, p.id desc`);
  const t = today();
  return { enCours: rows.filter((r) => !r.validity_end_date || r.validity_end_date >= t), terminees: rows.filter((r) => r.validity_end_date && r.validity_end_date < t) };
}

export type LegacyOpRow = { id: number; name: string; description: string | null; slug: string; is_in_pack: boolean; packs: string | null;
  start: string | null; order_deadline: string | null; delivery_request_deadline: string | null; end: string | null };

/** Opérations hors campagne terminées ou annulées (findAllOperationsClosed de l'outil d'origine). */
export async function listClosedLegacyOps() {
  await requireAdmin();
  return q<LegacyOpRow>(
    `select o.id, o.name, o.description, o.slug, coalesce(o.is_in_pack, false) is_in_pack,
            (select string_agg(p.slug, ' ' order by p.id) from jc.operation_packs op join jc.pack p on p.id = op.pack_id where op.operation_id = o.id) packs,
            to_char(o.operation_validity_start_date, 'YYYY-MM-DD') start, to_char(o.order_deadline, 'YYYY-MM-DD') order_deadline,
            to_char(o.delivery_request_deadline, 'YYYY-MM-DD') delivery_request_deadline, to_char(o.operation_validity_end_date, 'YYYY-MM-DD') "end"
       from jc.operations o
      where not coalesce(o.is_in_pack, false) and (o.operation_validity_end_date < $1::date or coalesce(o.is_canceled, false))
      order by o.operation_validity_end_date desc nulls last`, [today()]);
}
