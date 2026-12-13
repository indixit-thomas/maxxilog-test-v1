"use server";
import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { getPack } from "@/lib/admin-packs";
import { q, tx } from "@/lib/jc";
import { sanitizeHtml } from "@/lib/html";
import { checkVisual, newVisualName, storeVisual } from "@/lib/visuals";

export type OpFormState = { error?: string; values?: Record<string, string> } | undefined;

const INTS = [
  ["nb_pages", "Nombre de pages"], ["format_width", "Largeur"], ["format_length", "Longueur"], ["format_thickness", "Épaisseur"],
  ["nb_by_package", "Colisage"], ["nb_by_pallet", "Nombre par palette"], ["min_by_order", "Minimum de commande"], ["min_by_repiquage", "Minimum par repiquage"],
] as const;
const DECS = [["weight", "Poids"], ["recycling_fee", "Taxe recyclage"], ["price_store", "Prix magasin"], ["price_primary", "Prix zone primaire"], ["price_complementary", "Prix zone complémentaire"]] as const;
const FLAGS = ["has_repiquage", "is_repiquage_from_hq", "is_primary_area", "complementary_quantity", "is_order_not_mandatory", "has_cadenced_deliveries", "is_contact_for_options_enabled"] as const;

/** Création d'une opération dans une campagne (packId) ou modification (opId). */
export async function saveOperation(opId: number | null, packId: number | null, _: OpFormState, form: FormData): Promise<OpFormState> {
  await requireAdmin();
  const values = Object.fromEntries([...form.entries()].filter(([, v]) => typeof v === "string").map(([k, v]) => [k, String(v)]));
  const fail = (error: string) => ({ error, values });
  const name = values.name?.trim(), slug = values.slug?.trim().toUpperCase();
  if (!name) return fail("Le nom de l'opération est obligatoire.");
  if (!slug || !/^[A-Z0-9_-]{3,30}$/.test(slug)) return fail("Le slug doit faire 3 à 30 caractères : lettres, chiffres, tiret.");
  const n: Record<string, number | null> = {};
  for (const [k, label] of INTS) {
    const v = Number(values[k] || 0);
    if (!Number.isInteger(v) || v < 0) return fail(`${label} : nombre entier positif attendu.`);
    n[k] = v;
  }
  for (const [k, label] of DECS) {
    const raw = (values[k] ?? "").replace(",", ".").trim();
    const v = raw === "" ? (k === "recycling_fee" ? null : 0) : Number(raw);
    if (v !== null && (!Number.isFinite(v) || v < 0)) return fail(`${label} : nombre positif attendu.`);
    n[k] = v;
  }
  if (!n.nb_by_package) return fail("Le colisage (exemplaires par colis) est obligatoire.");
  const file = form.get("image_file");
  const upload = file instanceof File && file.size > 0 ? file : null;
  const bad = upload && checkVisual(upload);
  if (bad) return fail(bad);
  const f = Object.fromEntries(FLAGS.map((k) => [k, values[k] === "on"])) as Record<(typeof FLAGS)[number], boolean>;
  const dates = ["operation_validity_start_date", "operation_validity_end_date", "distributor_delivery_date"].map((k) => values[k] || null);
  if (dates.some((d) => d && !/^\d{4}-\d{2}-\d{2}$/.test(d))) return fail("Date invalide.");

  const dup = await q(`select 1 from jc.operations where slug = $1 and id <> coalesce($2, 0)`, [slug, opId]);
  if (dup.length) return fail(`Le slug « ${slug} » est déjà utilisé.`);

  let pack = packId ? await getPack(packId) : null;
  if (!pack && opId) {
    const [l] = await q<{ pack_id: number }>(`select pack_id from jc.operation_packs where operation_id = $1 limit 1`, [opId]);
    if (l) pack = await getPack(l.pack_id);
  }

  const id = await tx(async (c) => {
    const opParams = [name, slug, sanitizeHtml(values.description ?? ""), n.nb_pages, n.format_width, n.format_length, n.format_thickness, n.weight,
      n.nb_by_package, n.nb_by_pallet, n.min_by_order, n.min_by_repiquage, n.recycling_fee, ...dates,
      f.has_repiquage, f.is_repiquage_from_hq, f.is_primary_area, f.is_order_not_mandatory, f.has_cadenced_deliveries,
      pack?.order_deadline ?? null, pack?.delivery_deadline ?? null, pack?.billing_deadline ?? null];
    let oid = opId;
    if (oid) {
      await c.query(
        `update jc.operations set name = $2, slug = $3, description = $4, nb_pages = $5, format_width = $6, format_length = $7, format_thickness = $8,
           weight = $9, nb_by_package = $10, nb_by_pallet = $11, min_by_order = $12, min_by_repiquage = $13, recycling_fee = $14,
           operation_validity_start_date = $15, operation_validity_end_date = $16, distributor_delivery_date = $17, has_repiquage = $18,
           is_repiquage_from_hq = $19, is_primary_area = $20, is_order_not_mandatory = $21, has_cadenced_deliveries = $22, is_contact_for_options_enabled = $26,
           order_deadline = coalesce($23, order_deadline), delivery_deadline = coalesce($24, delivery_deadline), billing_deadline = coalesce($25, billing_deadline),
           updated_at = jc.now_paris() where id = $1`, [oid, ...opParams, f.is_contact_for_options_enabled]);
    } else {
      const r = await c.query(
        `insert into jc.operations (name, slug, description, nb_pages, format_width, format_length, format_thickness, weight, nb_by_package, nb_by_pallet,
           min_by_order, min_by_repiquage, recycling_fee, operation_validity_start_date, operation_validity_end_date, distributor_delivery_date,
           has_repiquage, is_repiquage_from_hq, is_primary_area, is_order_not_mandatory, has_cadenced_deliveries, order_deadline, delivery_deadline,
           billing_deadline, is_degressive_price, rounded_by, is_canceled, is_sender_log_purged, has_auto_relance, is_alert_stack_purged, is_in_pack,
           is_contact_for_options_enabled, created_at, updated_at)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24,
                 false, 'sup', false, false, false, false, true, $25, jc.now_paris(), jc.now_paris()) returning id`, [...opParams, f.is_contact_for_options_enabled]);
      oid = Number(r.rows[0].id);
      if (pack) {
        const first = (await c.query(`select count(*) from jc.operation_packs where pack_id = $1`, [pack.id])).rows[0].count === "0";
        await c.query(`insert into jc.operation_packs (operation_id, pack_id, is_master) values ($1, $2, $3)`, [oid, pack.id, first]);
        await c.query(`insert into jc.operation_user (operation_id, user_id) select $1, user_id from jc.pack_user where pack_id = $2`, [oid, pack.id]);
      }
    }
    // Prix (pack_number 0 = prix de base)
    const ps = await c.query(`select id from jc.operation_price_simple where operation_id = $1 and pack_number = 0`, [oid]);
    if (ps.rowCount)
      await c.query(`update jc.operation_price_simple set price_store = $2, price_primary = $3, price_complementary = $4, updated_at = jc.now_paris() where id = $1`,
        [ps.rows[0].id, n.price_store, n.price_primary, n.price_complementary]);
    else
      await c.query(`insert into jc.operation_price_simple (operation_id, pack_number, price_store, price_primary, price_complementary, is_degressive_price, created_at, updated_at)
                     values ($1, 0, $2, $3, $4, false, jc.now_paris(), jc.now_paris())`, [oid, n.price_store, n.price_primary, n.price_complementary]);
    // Règles de commande
    const type = (pack?.operation_category ?? "c").toLowerCase();
    const mode = type === "d" ? "AFFECTATION" : type === "c" ? "ENGAGEMENT" : "0";
    const cfg = [f.is_primary_area, n.min_by_order! > 0, f.has_repiquage, f.is_repiquage_from_hq, f.has_cadenced_deliveries, f.is_order_not_mandatory, f.complementary_quantity, f.is_contact_for_options_enabled];
    const exists = await c.query(`select id from jc.operation_category_config where operation_id = $1`, [oid]);
    if (exists.rowCount)
      await c.query(
        `update jc.operation_category_config set is_primary_area = $2, min_quantity = $3, has_repiquage = $4, is_repiquage_from_hq = $5,
           has_cadenced_deliveries = $6, is_order_not_mandatory = $7, complementary_quantity = $8, is_contact_for_options_enabled = $9 where id = $1`, [exists.rows[0].id, ...cfg]);
    else
      await c.query(
        `insert into jc.operation_category_config (operation_id, is_primary_area, min_quantity, has_repiquage, is_repiquage_from_hq, has_cadenced_deliveries,
           is_order_not_mandatory, complementary_quantity, global_quantity, store_quantity, distribution_quantity, primary_area_quantity,
           invoice_primary_area_quantity, is_contact_for_options_enabled, is_engagement, is_affected, name, invoice_store_prices, invoice_distribution_prices)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $10, $10, $11, $2, $2, $9, $12, $13, $14, $15, '["FIXE"]')`,
        [oid, ...cfg, mode, type === "d" ? "none" : mode, type === "c", type === "d", type.toUpperCase(), type === "d" ? '["FREE"]' : '["FIXE"]']);
    return oid;
  });

  // Visuel de couverture : nouveau fichier, ou retrait
  if (upload) {
    const vname = newVisualName(slug, upload);
    await storeVisual(vname, upload);
    await q(`update jc.operations set image = $2, image_name = $3, updated_at = jc.now_paris() where id = $1`, [id, vname, upload.name.slice(0, 255)]);
  } else if (values.image_remove === "on") {
    await q(`update jc.operations set image = null, image_name = null, updated_at = jc.now_paris() where id = $1`, [id]);
  }

  redirect(pack ? `/catalogue/campagnes/${pack.id}/operations` : `/catalogue/operations/${id}`);
}

/** Retire une opération d'une campagne (seulement si aucune commande ne l'utilise). */
export async function detachOperation(form: FormData) {
  await requireAdmin();
  const packId = Number(form.get("pack_id")), opId = Number(form.get("operation_id"));
  const used = await q(`select 1 from jc.order_pack_operation where operation_id = $1 limit 1`, [opId]);
  if (!used.length) await q(`delete from jc.operation_packs where pack_id = $1 and operation_id = $2`, [packId, opId]);
  refresh();
}
