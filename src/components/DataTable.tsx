"use client";
import { Fragment, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";

export type Col = { label: React.ReactNode; sortable?: boolean; className?: string };
export type Row = { key: string | number; cells: React.ReactNode[]; sort?: (string | number | null)[]; search?: string };

/** Numéros de page affichés par DataTables (« simple_numbers » : 7 boutons au plus, avec « … »). */
function pages(cur: number, total: number): (number | "…")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  if (cur <= 4) return [1, 2, 3, 4, 5, "…", total];
  if (cur >= total - 3) return [1, "…", total - 4, total - 3, total - 2, total - 1, total];
  return [1, "…", cur - 1, cur, cur + 1, "…", total];
}

/** Tableau au rendu DataTables (Bootstrap 4) de l'outil d'origine : nombre d'entrées, recherche, tri, pagination.
 *  `responsive` (priorité par colonne, 1 = la plus importante) reproduit l'extension Responsive : les colonnes qui ne tiennent pas
 *  sont masquées en commençant par la priorité la plus faible, et un « + » vert en début de ligne les affiche dessous. */
export function DataTable({ cols, rows, defaultSort = 0, selectable, onSelect, responsive }: {
  cols: Col[]; rows: Row[]; defaultSort?: number | null; selectable?: boolean; onSelect?: (keys: (string | number)[]) => void; activeColor?: string;
  responsive?: number[];
}) {
  const id = "dt" + useId().replace(/:/g, "");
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
  const go = (e: React.MouseEvent, p: number) => { e.preventDefault(); if (p >= 1 && p <= total) setPage(p); };
  const off = selectable ? 1 : 0;

  // Mode responsive : on masque une colonne à la fois tant que le tableau déborde de son conteneur.
  const box = useRef<HTMLDivElement>(null);
  const table = useRef<HTMLTableElement>(null);
  const [hidden, setHidden] = useState<number[]>([]);
  const [open, setOpen] = useState<Set<string | number>>(new Set());
  useEffect(() => {
    if (!responsive) return;
    const reset = () => setHidden([]);
    window.addEventListener("resize", reset);
    return () => window.removeEventListener("resize", reset);
  }, [responsive]);
  // Mesure après rendu (toutes colonnes visibles) puis masquage en une fois, par priorité décroissante, jusqu'à ce que le tableau tienne.
  useLayoutEffect(() => {
    if (!responsive || hidden.length || !box.current || !table.current) return;
    let excess = table.current.offsetWidth - box.current.clientWidth;
    if (excess <= 1) return;
    const widths = [...table.current.querySelectorAll<HTMLTableCellElement>("thead th")].slice(off).map((th) => th.offsetWidth);
    const order = cols.map((_, i) => i).filter((i) => (responsive[i] ?? 10000) > 1)
      .sort((a, b) => (responsive[b] ?? 10000) - (responsive[a] ?? 10000) || b - a);
    const hide: number[] = [];
    for (const i of order) { if (excess <= 1) break; hide.push(i); excess -= widths[i] ?? 0; }
    setHidden(hide);
  }, [responsive, hidden, cols, off, shown]);
  const collapsed = hidden.length > 0;
  const firstShown = cols.findIndex((_, i) => !hidden.includes(i));
  const visibleCount = cols.length - hidden.length + off;
  const toggleOpen = (k: string | number) => { const s = new Set(open); if (s.has(k)) s.delete(k); else s.add(k); setOpen(s); };

  return (
    <div className="table-responsive" ref={box}>
      <div id={`${id}_wrapper`} className="dataTables_wrapper dt-bootstrap4 no-footer">
        <div className="row">
          <div className="col-sm-12 col-md-6">
            <div className="dataTables_length"><label>Afficher{" "}
              <select className="custom-select custom-select-sm form-control form-control-sm" value={size} onChange={(e) => { setSize(+e.target.value); setPage(1); }}>
                {[10, 25, 50, 100].map((n) => <option key={n} value={n}>{n}</option>)}
              </select> entrées</label></div>
          </div>
          <div className="col-sm-12 col-md-6">
            <div className="dataTables_filter"><label>Rechercher :<input type="search" className="form-control form-control-sm" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} /></label></div>
          </div>
        </div>
        <div className="row"><div className="col-sm-12">
          <table ref={table} className={`js_datatable table table-striped b-t b-b dataTable no-footer${responsive ? " dtr-inline" : ""}${collapsed ? " collapsed" : ""}`} role="grid">
            <thead>
              <tr role="row">
                {selectable && <th className="sorting_disabled dt-checkboxes-cell"><input type="checkbox" aria-label="Tout sélectionner" checked={allOnPage} onChange={toggleAll} /></th>}
                {cols.map((c, i) => {
                  const can = c.sortable !== false;
                  const cls = !can ? "sorting_disabled" : sort?.i === i ? (sort.dir === 1 ? "sorting_asc" : "sorting_desc") : "sorting";
                  return (
                    <th key={i} className={`${cls} ${c.className ?? ""}`} tabIndex={can ? 0 : undefined} style={hidden.includes(i) ? { display: "none" } : undefined}
                      aria-sort={sort?.i === i ? (sort.dir === 1 ? "ascending" : "descending") : undefined}
                      onClick={() => can && setSort(sort?.i === i ? { i, dir: sort.dir === 1 ? -1 : 1 } : { i, dir: 1 })}>{c.label}</th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {shown.map((r, ri) => {
                const isOpen = collapsed && open.has(r.key);
                return (
                  <Fragment key={r.key}>
                    <tr role="row" className={`${ri % 2 === 0 ? "odd" : "even"}${isOpen ? " parent" : ""}`}>
                      {selectable && <td className="dt-checkboxes-cell"><input type="checkbox" aria-label="Sélectionner" checked={sel.has(r.key)} onChange={() => toggle(r.key)} /></td>}
                      {r.cells.map((c, i) => hidden.includes(i) ? <td key={i} style={{ display: "none" }}>{c}</td> : (
                        <td key={i} className={`${sort?.i === i ? "sorting_1" : ""} ${cols[i]?.className ?? ""}${collapsed && i === firstShown ? " dtr-control" : ""}`}
                          onClick={collapsed && i === firstShown ? () => toggleOpen(r.key) : undefined}>{c}</td>
                      ))}
                    </tr>
                    {isOpen && (
                      <tr className="child">
                        <td className="child" colSpan={visibleCount}>
                          <ul data-dtr-index={ri} className="dtr-details">
                            {cols.map((c, i) => hidden.includes(i) && (
                              <li key={i} data-dtr-index={i} data-dt-row={ri} data-dt-column={i}>
                                <span className="dtr-title">{c.label}</span> <span className="dtr-data">{r.cells[i]}</span>
                              </li>
                            ))}
                          </ul>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
              {shown.length === 0 && <tr className="odd"><td colSpan={visibleCount} className="dataTables_empty" valign="top">Aucune donnée disponible dans le tableau</td></tr>}
            </tbody>
          </table>
        </div></div>
        <div className="row">
          <div className="col-sm-12 col-md-5">
            <div className="dataTables_info" role="status" aria-live="polite">
              {filtered.length ? `Affichage de ${(cur - 1) * size + 1} à ${Math.min(cur * size, filtered.length)} sur ${filtered.length} entrées` : "Affichage de 0 à 0 sur 0 entrées"}
              {q.trim() && filtered.length !== rows.length ? ` (filtrées depuis un total de ${rows.length} entrées)` : ""}
            </div>
          </div>
          <div className="col-sm-12 col-md-7">
            <div className="dataTables_paginate paging_simple_numbers">
              <ul className="pagination">
                <li className={`paginate_button page-item previous ${cur === 1 ? "disabled" : ""}`}><a href="#" className="page-link" onClick={(e) => go(e, cur - 1)}>Précédente</a></li>
                {pages(cur, total).map((p, i) => p === "…"
                  ? <li key={i} className="paginate_button page-item disabled"><a href="#" className="page-link" onClick={(e) => e.preventDefault()}>…</a></li>
                  : <li key={i} className={`paginate_button page-item ${p === cur ? "active" : ""}`}><a href="#" className="page-link" onClick={(e) => go(e, p)}>{p}</a></li>)}
                <li className={`paginate_button page-item next ${cur === total ? "disabled" : ""}`}><a href="#" className="page-link" onClick={(e) => go(e, cur + 1)}>Suivante</a></li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
