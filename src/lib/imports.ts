import "server-only";
import { q, tx } from "./jc";

// Imports de campagne de l'outil d'origine (ImportController) : un fichier CSV par opération.
export const IMPORT_TYPES = {
  primaryArea: { label: "Zones primaires", table: "primary_area", cols: ["code_magasin", "type", "quantite_primaire"], qty: "quantite_primaire" },
  engagement: { label: "Engagements", table: "engagement", cols: ["code_magasin", "quantite_engagement"], qty: "quantite_engagement" },
  assignment: { label: "Affectations", table: "assignment", cols: ["code_magasin", "quantite_affectation"], qty: "quantite_affectation" },
} as const;
export type ImportType = keyof typeof IMPORT_TYPES;

export type ImportReport = { nbLine: number; success: number; error: number; lines: string[] };

/** Même logique que l'original : une ligne par magasin, mise à jour si le magasin a déjà une valeur pour l'opération. */
export async function runImport(type: ImportType, operationId: number, table: string[][]): Promise<ImportReport | { fatal: string }> {
  const t = IMPORT_TYPES[type];
  const norm = (s: string) => s.trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const head = (table[0] ?? []).map(norm);
  const idx = Object.fromEntries(t.cols.map((c) => [c, head.indexOf(c)])) as Record<string, number>;
  const missing = t.cols.filter((c) => idx[c] < 0);
  if (missing.length) return { fatal: `Fichier mal formaté : colonne(s) manquante(s) ${missing.join(", ")}. Colonnes attendues : ${t.cols.join(" ; ")}.` };
  const stores = new Map((await q<{ id: number; code: string }>(`select id, upper(code) code from jc.stores`)).map((s) => [s.code, Number(s.id)]));
  const rep: ImportReport = { nbLine: 0, success: 0, error: 0, lines: [] };
  await tx(async (c) => {
    for (const row of table.slice(1)) {
      if (row.every((v) => !v.trim())) continue;
      rep.nbLine++;
      const code = (row[idx.code_magasin] ?? "").trim();
      const rawQty = (row[idx[t.qty]] ?? "").trim();
      const kind = type === "primaryArea" ? (row[idx.type] ?? "").trim() : null;
      const fail = (msg: string) => { rep.error++; rep.lines.push(`${code || `ligne ${rep.nbLine + 1}`} : ${msg}`); };
      if (!code) { fail("code_magasin non renseigné."); continue; }
      if (type === "primaryArea" && !kind) { fail("Type non renseigné."); continue; }
      if (!rawQty) { fail("Quantité non renseignée."); continue; }
      const storeId = stores.get(code.toUpperCase());
      if (!storeId) { fail(`code_magasin non trouvé : ${code}`); continue; }
      const qty = Number(rawQty.replace(/\D/g, "") || 0);
      const upd = await c.query(
        `update jc.${t.table} set quantity = $3, ${kind !== null ? "type = $4, " : ""}updated_at = jc.now_paris() where operation_id = $1 and store_id = $2`,
        kind !== null ? [operationId, storeId, qty, kind] : [operationId, storeId, qty]);
      if (!upd.rowCount) await c.query(
        `insert into jc.${t.table} (operation_id, store_id, quantity${kind !== null ? ", type" : ""}, created_at, updated_at)
         values ($1, $2, $3${kind !== null ? ", $4" : ""}, jc.now_paris(), jc.now_paris())`, kind !== null ? [operationId, storeId, qty, kind] : [operationId, storeId, qty]);
      rep.success++;
    }
    await c.query(`insert into jc.pack_import (operation_id, type, nb_line, nb_success, nb_error, created_at, updated_at) values ($1, $2, $3, $4, $5, jc.now_paris(), jc.now_paris())`,
      [operationId, t.label, rep.nbLine, rep.success, rep.error]);
  });
  return rep;
}

export const importHistory = () => q<{ id: number; date: string; ts: string; slug: string | null; op: string; pack: string | null; type: string; nb_line: number; nb_success: number; nb_error: number }>(
  `select i.id, to_char(i.created_at, 'DD/MM/YYYY HH24:MI:SS') date, to_char(i.created_at, 'YYYY-MM-DD HH24:MI:SS') ts, o.slug, o.name op,
          (select p.name from jc.operation_packs x join jc.pack p on p.id = x.pack_id where x.operation_id = o.id limit 1) pack,
          i.type, i.nb_line, i.nb_success, i.nb_error
     from jc.pack_import i left join jc.operations o on o.id = i.operation_id order by i.id desc`);

export const importableOperations = () => q<{ id: number; label: string; cat: string | null }>(
  `select o.id, o.name || coalesce(' — ' || p.name, '') label, p.operation_category cat
     from jc.operations o left join jc.operation_packs x on x.operation_id = o.id left join jc.pack p on p.id = x.pack_id
    where coalesce(p.validity_end_date, o.operation_validity_end_date, jc.now_paris()::date) >= jc.now_paris()::date - 90
    order by coalesce(p.validity_start_date, o.operation_validity_start_date) desc nulls last, o.name`);
