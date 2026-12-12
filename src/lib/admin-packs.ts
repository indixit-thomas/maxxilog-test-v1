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
