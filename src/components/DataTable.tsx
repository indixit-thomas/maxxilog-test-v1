"use client";
import { useMemo, useState } from "react";

export type Col = { label: React.ReactNode; sortable?: boolean; className?: string };
export type Row = { key: string | number; cells: React.ReactNode[]; sort?: (string | number | null)[]; search?: string };

function pages(cur: number, total: number): (number | "…")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  if (cur <= 4) return [1, 2, 3, 4, 5, "…", total];
  if (cur >= total - 3) return [1, "…", total - 4, total - 3, total - 2, total - 1, total];
  return [1, "…", cur - 1, cur, cur + 1, "…", total];
}

export function DataTable({ cols, rows, defaultSort = 0, selectable, onSelect, activeColor = "teal" }: {
  cols: Col[]; rows: Row[]; defaultSort?: number | null; selectable?: boolean; onSelect?: (keys: (string | number)[]) => void; activeColor?: "teal" | "brand";
}) {
  const [size, setSize] = useState(10);
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<{ i: number; dir: 1 | -1 } | null>(defaultSort === null ? null : { i: defaultSort, dir: 1 });
  const [page, setPage] = useState(1);
  const [sel, setSel] = useState<Set<string | number>>(new Set());

  const filtered = useMemo(() => {
    const n = q.trim().toLowerCase();
    let r = n ? rows.filter((x) => (x.search ?? "").toLowerCase().includes(n)) : rows;
    if (sort) {
      r = [...r].sort((a, b) => {
        const va = a.sort?.[sort.i] ?? "", vb = b.sort?.[sort.i] ?? "";
        return (typeof va === "number" && typeof vb === "number" ? va - vb : String(va).localeCompare(String(vb), "fr", { numeric: true })) * sort.dir;
      });
    }
    return r;
  }, [rows, q, sort]);

  const total = Math.max(1, Math.ceil(filtered.length / size));
  const cur = Math.min(page, total);
  const shown = filtered.slice((cur - 1) * size, cur * size);
  const toggle = (k: string | number) => {
    const s = new Set(sel); if (s.has(k)) s.delete(k); else s.add(k); setSel(s); onSelect?.([...s]);
  };
  const allOnPage = shown.length > 0 && shown.every((r) => sel.has(r.key));
  const toggleAll = () => {
    const s = new Set(sel); shown.forEach((r) => (allOnPage ? s.delete(r.key) : s.add(r.key))); setSel(s); onSelect?.([...s]);
  };
  const act = activeColor === "teal" ? "bg-teal border-teal" : "bg-brand border-brand";

  return (
    <div className="text-[14px]">
      <div className="flex items-center justify-between px-4 py-4">
        <label className="flex items-center gap-1">Afficher
          <select className="input mx-1 w-[72px] py-1 text-xs" value={size} onChange={(e) => { setSize(+e.target.value); setPage(1); }}>
            {[10, 25, 50, 100].map((n) => <option key={n}>{n}</option>)}
          </select> entrées</label>
        <label className="flex items-center gap-2">Rechercher :
          <input className="input w-[175px] py-1" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        </label>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-y border-gray-200 text-left align-bottom">
              {selectable && <th className="w-10 px-4 py-3"><input type="checkbox" checked={allOnPage} onChange={toggleAll} /></th>}
              {cols.map((c, i) => (
                <th key={i} className={`px-4 py-3 font-semibold text-[#222] ${c.className ?? ""} ${c.sortable !== false ? "cursor-pointer select-none" : ""}`}
                  onClick={() => c.sortable !== false && setSort(sort?.i === i ? { i, dir: sort.dir === 1 ? -1 : 1 } : { i, dir: 1 })}>
                  <span className="flex items-end justify-between gap-2">
                    <span>{c.label}</span>
                    {c.sortable !== false && (
                      <span className={`text-[11px] ${sort?.i === i ? "text-gray-700" : "text-gray-300"}`}>{sort?.i === i ? (sort.dir === 1 ? "▲" : "▼") : "⇅"}</span>
                    )}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((r, ri) => (
              <tr key={r.key} className={`align-top ${ri % 2 === 0 ? "bg-[#f9f9f9]" : "bg-white"}`}>
                {selectable && <td className="px-4 py-4"><input type="checkbox" checked={sel.has(r.key)} onChange={() => toggle(r.key)} /></td>}
                {r.cells.map((c, i) => <td key={i} className={`px-4 py-4 ${cols[i]?.className ?? ""}`}>{c}</td>)}
              </tr>
            ))}
            {shown.length === 0 && <tr><td colSpan={cols.length + (selectable ? 1 : 0)} className="py-6 text-center text-gray-500">Aucune donnée disponible</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4">
        <span>Affichage de {filtered.length ? (cur - 1) * size + 1 : 0} à {Math.min(cur * size, filtered.length)} sur {filtered.length} entrées</span>
        <div className="flex">
          <button className="border border-gray-200 px-3 py-2 disabled:text-gray-400" disabled={cur === 1} onClick={() => setPage(cur - 1)}>Précédente</button>
          {pages(cur, total).map((p, i) => p === "…"
            ? <span key={i} className="border border-l-0 border-gray-200 px-3 py-2">…</span>
            : <button key={i} onClick={() => setPage(p)} className={`border border-l-0 px-3 py-2 ${p === cur ? `${act} text-white` : "border-gray-200"}`}>{p}</button>)}
          <button className="border border-l-0 border-gray-200 px-3 py-2 disabled:text-gray-400" disabled={cur === total} onClick={() => setPage(cur + 1)}>Suivante</button>
        </div>
      </div>
    </div>
  );
}
