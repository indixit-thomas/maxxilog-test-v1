"use server";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { getPack } from "@/lib/admin-packs";
import { q, today, tx } from "@/lib/jc";
import { sanitizeHtml } from "@/lib/html";

export type PackFormState = { error?: string; values?: Record<string, string> } | undefined;

const DATES = [
  ["validity_start_date", "Date d'ouverture de la campagne", true],
  ["order_deadline", "Date butoir de collecte des commandes (fin étape 1)", true],
  ["delivery_deadline", "Date butoir collecte des livraisons (fin étape 2)", true],
  ["billing_deadline", "Date butoir collecte des préférences de facturation (fin étape 3)", true],
  ["cadenced_deliveries_deadline", "Date butoir collecte des livraisons cadencées (fin étape 4)", false],
  ["options_deadline", "Date butoir collecte des options marketing (fin étape 5)", false],
  ["validity_end_date", "Date de clôture de la campagne", true],
] as const;

/** Création (id absent) ou modification d'une campagne. */
export async function savePack(id: number | null, _: PackFormState, form: FormData): Promise<PackFormState> {
  await requireAdmin();
  const values = Object.fromEntries([...form.entries()].map(([k, v]) => [k, String(v)]));
  const fail = (error: string) => ({ error, values });
  const name = values.name?.trim(), slug = values.slug?.trim().toUpperCase();
  const type = values.operation_category;
  if (!name) return fail("Le nom de la campagne est obligatoire.");
  if (!slug || !/^[A-Z0-9_-]{3,30}$/.test(slug)) return fail("Le slug doit faire 3 à 30 caractères : lettres, chiffres, tiret.");
  if (!["a", "b", "c", "d"].includes(type ?? "")) return fail("Choisissez le type de campagne.");

  const existing = id ? await getPack(id) : null;
  if (id && !existing) return fail("Campagne introuvable.");
  const t = today();
  const dates: Record<string, string | null> = {};
  for (const [key, label, required] of DATES) {
    // Une date déjà passée n'est plus modifiable : on garde la valeur enregistrée
    const old = existing?.[key] ?? null;
    const v = old && old < t ? old : values[key] || null;
    if (v && !/^\d{4}-\d{2}-\d{2}$/.test(v)) return fail(`${label} : date invalide.`);
    if (required && !v) return fail(`${label} : obligatoire.`);
    dates[key] = v;
  }
  const start = dates.validity_start_date!, end = dates.validity_end_date!;
  for (const [key, label] of DATES)
    if (dates[key] && (dates[key]! < start || dates[key]! > end)) return fail(`${label} : doit être comprise entre l'ouverture et la clôture.`);

  const dup = await q(`select 1 from jc.pack where slug = $1 and id <> coalesce($2, 0)`, [slug, id]);
  if (dup.length) return fail(`Le slug « ${slug} » est déjà utilisé.`);

  const params = [name, slug, type, sanitizeHtml(values.description ?? ""), sanitizeHtml(values.description_step1 ?? ""),
    dates.validity_start_date, dates.order_deadline, dates.delivery_deadline, dates.billing_deadline,
    dates.cadenced_deliveries_deadline, dates.options_deadline, dates.validity_end_date, values.is_survey_enabled === "on"];
  let packId = id;
  if (id) {
    await q(`update jc.pack set name = $2, slug = $3, operation_category = $4, description = $5, description_step1 = $6,
               validity_start_date = $7, order_deadline = $8, delivery_deadline = $9, billing_deadline = $10,
               cadenced_deliveries_deadline = $11, options_deadline = $12, validity_end_date = $13, is_survey_enabled = $14 where id = $1`, [id, ...params]);
  } else {
    packId = await tx(async (c) => {
      const r = await c.query(
        `insert into jc.pack (name, slug, operation_category, description, description_step1, validity_start_date, order_deadline, delivery_deadline,
           billing_deadline, cadenced_deliveries_deadline, options_deadline, validity_end_date, is_survey_enabled, is_multi_pack, pack_version)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, false, 3) returning id`, params);
      const nid = Number(r.rows[0].id);
      // Par défaut, la campagne est proposée à tous les adhérents actifs
      await c.query(`insert into jc.pack_user (pack_id, user_id) select $1, id from jc."user" where roles like '%ROLE_MEMBER%' and is_active`, [nid]);
      return nid;
    });
  }
  redirect(`/catalogue/campagnes/${packId}/operations${id ? "" : "?nouvelle=1"}`);
}

/** Suppression d'une campagne (pack_admin_delete de l'original) : seulement si aucune commande n'existe.
 *  Les opérations ne sont pas supprimées, seulement détachées ; les relances et liens de la campagne le sont. */
export async function deletePack(id: number): Promise<{ error?: string }> {
  await requireAdmin();
  const [{ n }] = await q<{ n: number }>(`select count(*)::int n from jc.order_pack where pack_id = $1`, [id]);
  if (n > 0) return { error: "Suppression impossible car au moins une commande est présente." };
  await tx(async (c) => {
    await c.query(`delete from jc.statistics where statistics_pack_id in (select id from jc.statistics_pack where pack_id = $1)`, [id]);
    for (const t of ["statistics_pack", "alert_stack", "operation_packs", "survey", "discount", "pack_document", "pack_user"])
      await c.query(`delete from jc.${t} where pack_id = $1`, [id]);
    await c.query(`delete from jc.pack where id = $1`, [id]);
  });
  const { refresh } = await import("next/cache");
  refresh();
  return {};
}
