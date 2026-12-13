import "server-only";
import { requireAdmin } from "./auth";
import { q } from "./jc";
import { IMAGE_SQL } from "./visuals";

export type OpForm = {
  id: number | null; name: string; slug: string; description: string;
  operation_validity_start_date: string | null; operation_validity_end_date: string | null; distributor_delivery_date: string | null;
  nb_pages: number; format_width: number; format_length: number; format_thickness: number; weight: number;
  nb_by_package: number; nb_by_pallet: number; min_by_order: number; min_by_repiquage: number; recycling_fee: number | null;
  price_store: number; price_primary: number; price_complementary: number;
  has_repiquage: boolean; is_repiquage_from_hq: boolean; is_primary_area: boolean; complementary_quantity: boolean;
  is_order_not_mandatory: boolean; has_cadenced_deliveries: boolean; is_contact_for_options_enabled: boolean;
  /** visuel de couverture (nom du fichier stocké) */
  image: string | null;
};

export async function getOperationForm(id: number): Promise<OpForm | null> {
  await requireAdmin();
  const [o] = await q<OpForm>(
    `select o.id, o.name, o.slug, coalesce(o.description, '') description, o.operation_validity_start_date, o.operation_validity_end_date,
            o.distributor_delivery_date, o.nb_pages, o.format_width, o.format_length, o.format_thickness, o.weight, o.nb_by_package,
            o.nb_by_pallet, coalesce(o.min_by_order, 0) min_by_order, o.min_by_repiquage, o.recycling_fee,
            coalesce(ps.price_store, 0) price_store, coalesce(ps.price_primary, 0) price_primary, coalesce(ps.price_complementary, 0) price_complementary,
            coalesce(c.has_repiquage, o.has_repiquage, true) has_repiquage, coalesce(c.is_repiquage_from_hq, o.is_repiquage_from_hq) is_repiquage_from_hq,
            coalesce(c.is_primary_area, o.is_primary_area) is_primary_area, coalesce(c.complementary_quantity, false) complementary_quantity,
            coalesce(c.is_order_not_mandatory, o.is_order_not_mandatory) is_order_not_mandatory,
            coalesce(c.has_cadenced_deliveries, o.has_cadenced_deliveries) has_cadenced_deliveries,
            coalesce(c.is_contact_for_options_enabled, o.is_contact_for_options_enabled, false) is_contact_for_options_enabled, ${IMAGE_SQL()}
       from jc.operations o left join jc.operation_price_simple ps on ps.operation_id = o.id and ps.pack_number = 0
       left join jc.operation_category_config c on c.operation_id = o.id where o.id = $1`, [id]);
  return o ?? null;
}

/** Réglages par défaut d'une opération selon le type de campagne (C et D d'après l'historique). */
export function defaultsForType(type: string | null): Partial<OpForm> {
  if (type === "d") return { has_repiquage: true, is_repiquage_from_hq: true, is_primary_area: false, complementary_quantity: true, is_order_not_mandatory: false, has_cadenced_deliveries: true };
  if (type === "c") return { has_repiquage: true, is_repiquage_from_hq: false, is_primary_area: false, complementary_quantity: true, is_order_not_mandatory: true, has_cadenced_deliveries: true };
  return { has_repiquage: true, is_repiquage_from_hq: true, is_primary_area: true, complementary_quantity: false, is_order_not_mandatory: false, has_cadenced_deliveries: false };
}

export async function getPackOperations(packId: number) {
  await requireAdmin();
  return q<{ id: number; name: string; slug: string; is_master: boolean; price_store: number | null; price_complementary: number | null;
    nb_by_package: number | null; min_by_order: number | null }>(
    `select o.id, o.name, o.slug, op.is_master, ps.price_store, ps.price_complementary, o.nb_by_package, o.min_by_order
       from jc.operation_packs op join jc.operations o on o.id = op.operation_id
       left join jc.operation_price_simple ps on ps.operation_id = o.id and ps.pack_number = 0
      where op.pack_id = $1 order by op.is_master desc, o.id`, [packId]);
}

export type OpListRow = {
  id: number; slug: string; name: string; description: string | null; is_in_pack: boolean; packs: string | null; canceled: boolean;
  start: string | null; order_deadline: string | null; delivery_request_deadline: string | null; end: string | null; launched: boolean;
};
/** Opérations pour « Gestion des opérations catalogues » (operation_admin/index.html.twig). */
export async function listAllOperations() {
  await requireAdmin();
  return q<OpListRow>(
    `select o.id, o.slug, o.name, o.description, coalesce(o.is_in_pack, false) is_in_pack, coalesce(o.is_canceled, false) canceled,
            (select string_agg(p.slug, ' ' order by p.id) from jc.operation_packs op join jc.pack p on p.id = op.pack_id where op.operation_id = o.id) packs,
            to_char(o.operation_validity_start_date, 'YYYY-MM-DD') start, to_char(o.order_deadline, 'YYYY-MM-DD') order_deadline,
            to_char(o.delivery_request_deadline, 'YYYY-MM-DD') delivery_request_deadline, to_char(o.operation_validity_end_date, 'YYYY-MM-DD') "end",
            exists (select 1 from jc.operation_packs op where op.operation_id = o.id) launched
       from jc.operations o order by o.operation_validity_start_date desc nulls last, o.id desc`);
}
