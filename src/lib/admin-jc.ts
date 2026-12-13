import "server-only";
import type { PoolClient } from "pg";
import { requireAdmin } from "./auth";
import { q, today, tx } from "./jc";

export async function listMembers() {
  await requireAdmin();
  return q<{ id: number; adherent_code: string; name: string; surnames: string; stores: number; companies: number; orders: number }>(
    `select u.id, u.adherent_code, u.name, u.surnames,
            (select count(*) from jc.stores s join jc.user_company uc on uc.company_id = s.company_id where uc.user_id = u.id and s.is_active) stores,
            (select count(*) from jc.user_company uc where uc.user_id = u.id) companies,
            (select count(*) from jc.order_pack o where o.user_id = u.id) orders
       from jc."user" u where u.roles like '%ROLE_MEMBER%' and u.is_active order by u.adherent_code`);
}

export async function listPacks() {
  await requireAdmin();
  return q<{ id: number; name: string; slug: string; validity_start_date: string; validity_end_date: string; order_deadline: string | null;
    operation_category: string | null; pack_version: number; ops: string; orders: number; validated: number }>(
    `select p.id, p.name, p.slug, p.validity_start_date, p.validity_end_date, p.order_deadline, p.operation_category, p.pack_version,
            coalesce((select string_agg(o.name, ', ' order by o.id) from jc.operation_packs op join jc.operations o on o.id = op.operation_id where op.pack_id = p.id), '') ops,
            (select count(*) from jc.order_pack o where o.pack_id = p.id) orders,
            (select count(*) from jc.order_pack o where o.pack_id = p.id and not o.is_draft) validated
       from jc.pack p order by p.validity_start_date desc, p.id desc`);
}

/** Copie une ligne en remplaçant certaines colonnes ; renvoie l'id créé. */
async function copyRow(c: PoolClient, table: string, id: number, overrides: Record<string, unknown>) {
  const cols = (await c.query(
    `select column_name from information_schema.columns where table_schema = 'jc' and table_name = $1 and column_name <> 'id' order by ordinal_position`, [table])).rows
    .map((r) => String(r.column_name));
  const keys = Object.keys(overrides);
  const sel = cols.map((col) => (keys.includes(col) ? `$${keys.indexOf(col) + 2}` : `"${col}"`));
  const r = await c.query(
    `insert into jc."${table}" (${cols.map((x) => `"${x}"`).join(", ")}) select ${sel.join(", ")} from jc."${table}" where id = $1 returning id`,
    [id, ...keys.map((k) => overrides[k])]);
  return Number(r.rows[0].id);
}

const addDays = (d: string, n: number) => {
  const x = new Date(d + "T12:00:00Z");
  x.setUTCDate(x.getUTCDate() + n);
  return x.toISOString().slice(0, 10);
};

/** Crée une copie ouverte d'une campagne de l'historique, pour tester le parcours de commande. */
export async function duplicateForTest(packId: number) {
  await requireAdmin();
  const t = today();
  const end = addDays(t, 30), deadline = addDays(t, 21);
  return tx(async (c) => {
    const [p] = (await c.query(`select name, slug from jc.pack where id = $1`, [packId])).rows;
    if (!p) throw new Error("Campagne introuvable");
    const n = Number((await c.query(`select count(*) from jc.pack where slug like $1`, [`${p.slug}-TEST%`])).rows[0].count) + 1;
    const slug = `${p.slug}-TEST${n}`;
    const newPack = await copyRow(c, "pack", packId, {
      name: `TEST ${n} – ${p.name}`, slug, validity_start_date: t, validity_end_date: end, order_deadline: deadline,
      delivery_deadline: deadline, billing_deadline: deadline, cadenced_deliveries_deadline: null, options_deadline: null,
    });
    await c.query(`insert into jc.pack_user (pack_id, user_id) select $2, user_id from jc.pack_user where pack_id = $1`, [packId, newPack]);
    const links = (await c.query(`select id, operation_id from jc.operation_packs where pack_id = $1`, [packId])).rows;
    for (const l of links) {
      const oldOp = Number(l.operation_id);
      const [o] = (await c.query(`select slug from jc.operations where id = $1`, [oldOp])).rows;
      const newOp = await copyRow(c, "operations", oldOp, {
        slug: `${o.slug}-T${n}`, order_deadline: deadline, delivery_deadline: deadline, billing_deadline: deadline,
        delivery_request_deadline: deadline, created_at: new Date(), updated_at: new Date(),
      });
      await copyRow(c, "operation_packs", Number(l.id), { operation_id: newOp, pack_id: newPack });
      for (const table of ["operation_category_config", "operation_price_simple"]) {
        for (const r of (await c.query(`select id from jc."${table}" where operation_id = $1`, [oldOp])).rows) {
          const nid = await copyRow(c, table, Number(r.id), { operation_id: newOp });
          if (table === "operation_price_simple")
            await c.query(
              `insert into jc.operation_price_decreasing (operation_price_simple_id, to_value, price, created_at, updated_at)
               select $2, to_value, price, jc.now_paris(), jc.now_paris() from jc.operation_price_decreasing where operation_price_simple_id = $1`, [r.id, nid]);
        }
      }
      await c.query(`insert into jc.operation_user (operation_id, user_id) select $2, user_id from jc.operation_user where operation_id = $1`, [oldOp, newOp]);
      await c.query(`insert into jc.operation_option (operation_id, option_id) select $2, option_id from jc.operation_option where operation_id = $1`, [oldOp, newOp]);
    }
    return slug;
  });
}
