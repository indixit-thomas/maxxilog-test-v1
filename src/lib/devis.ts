import "server-only";
import { requireAdmin } from "./auth";
import { q, tx } from "./jc";

export type Devis = { store_id: number; code: string; name: string; t1: number | null; t2: number | null; t3: number | null; t4: number | null };

/** Tarifs de transport par magasin : 1, 2, 3 palettes, puis 4 palettes et plus. */
export async function listDevis() {
  await requireAdmin();
  return q<Devis>(
    `select s.id store_id, s.code, s.name,
            max(qq.price) filter (where qq.quantity = 1) t1, max(qq.price) filter (where qq.quantity = 2) t2,
            max(qq.price) filter (where qq.quantity = 3) t3, max(qq.price) filter (where qq.quantity = 4) t4
       from jc.delivery_quote d join jc.stores s on s.id = d.store_id
       left join jc.delivery_quote_quantity qq on qq.delivery_quote_id = d.id
      group by s.id, s.code, s.name order by s.code`);
}

/** Met à jour (ou crée) les tarifs d'un magasin, repéré par son code. */
export async function upsertDevis(rows: { code: string; prices: (number | null)[] }[]) {
  await requireAdmin();
  return tx(async (c) => {
    let updated = 0;
    const unknown: string[] = [];
    for (const r of rows) {
      const st = await c.query(`select id from jc.stores where code = $1 order by is_active desc limit 1`, [r.code]);
      if (!st.rowCount) { unknown.push(r.code); continue; }
      const storeId = st.rows[0].id;
      let dq = await c.query(`select id from jc.delivery_quote where store_id = $1`, [storeId]);
      if (!dq.rowCount) dq = await c.query(`insert into jc.delivery_quote (store_id) values ($1) returning id`, [storeId]);
      const id = dq.rows[0].id;
      await c.query(`delete from jc.delivery_quote_quantity where delivery_quote_id = $1`, [id]);
      for (let i = 0; i < 4; i++)
        if (r.prices[i] != null)
          await c.query(`insert into jc.delivery_quote_quantity (delivery_quote_id, quantity, price) values ($1, $2, $3)`, [id, i + 1, r.prices[i]]);
      updated++;
    }
    return { updated, unknown };
  });
}
