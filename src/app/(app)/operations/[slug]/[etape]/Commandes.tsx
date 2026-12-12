"use client";
import { useMemo, useState, useTransition } from "react";
import { FaEnvelope, FaMobileAlt, FaPhoneAlt, FaPencilAlt } from "react-icons/fa";
import { DataTable } from "@/components/DataTable";
import { applyGroupAction } from "./actions";

type C = { id: number; civilite: string | null; nom: string; prenoms: string | null; email: string | null; mobile: string | null; telephone: string | null;
  magasin: string; cp: string; operation: string; qte_magasin: number; qte_zone_primaire: number; qte_zone_totale: number; statut: string };

export function Commandes({ rows, statuts }: { rows: C[]; statuts: string[] }) {
  const [filtre, setFiltre] = useState("");
  const [action, setAction] = useState("");
  const [sel, setSel] = useState<(string | number)[]>([]);
  const [pending, start] = useTransition();
  const data = useMemo(() => (filtre ? rows.filter((r) => r.statut === filtre) : rows), [rows, filtre]);
  return (
    <>
      <div className="flex flex-wrap gap-5 px-4 pt-2">
        <select className="input w-[465px] py-2 text-[15px]" value={filtre} onChange={(e) => setFiltre(e.target.value)}>
          <option value="">Choisir un statut</option>{statuts.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select className="input w-[465px] py-2 text-[15px]" value={action} onChange={(e) => setAction(e.target.value)}>
          <option value="">Choisir une action</option>{statuts.map((s) => <option key={s} value={s}>Passer en « {s} »</option>)}
        </select>
        <button disabled={!action || !sel.length || pending} className="rounded border border-brand px-4 text-[15px] text-brand disabled:opacity-50"
          onClick={() => start(() => applyGroupAction(sel.map(Number), action))}>
          {pending ? "Application…" : "Appliquer les actions groupées"}
        </button>
      </div>
      <DataTable key={filtre} selectable onSelect={setSel} activeColor="brand" defaultSort={null}
        cols={[{ label: "Adhérent" }, { label: "Magasins" }, { label: "Opération" }, { label: "Quantités Magasin" }, { label: "Quantités Zone primaire" }, { label: "Quantités Zone totale" }, { label: "Statut" }, { label: "Relance", sortable: false }, { label: "Actions", sortable: false }]}
        rows={data.map((r) => ({
          key: r.id, search: `${r.nom} ${r.prenoms} ${r.magasin} ${r.statut}`,
          sort: [r.nom, r.magasin, r.operation, r.qte_magasin, r.qte_zone_primaire, r.qte_zone_totale, r.statut, "", ""],
          cells: [`${r.civilite ?? ""} ${r.nom} ${r.prenoms ?? ""}`, `${r.magasin} (${r.cp})`, r.operation, `${r.qte_magasin} ex`, `${r.qte_zone_primaire} ex`, `${r.qte_zone_totale} ex`, r.statut,
            <span key="r" className="flex flex-col items-center gap-2 text-[20px] text-[#222]">
              {r.email && <a href={`mailto:${r.email}`} title={r.email}><FaEnvelope /></a>}
              {r.mobile && <a href={`sms:${r.mobile}`} title={r.mobile}><FaMobileAlt className="text-[16px]" /></a>}
              {r.telephone && <a href={`tel:${r.telephone}`} title={r.telephone}><FaPhoneAlt className="text-[17px]" /></a>}
            </span>,
            <FaPencilAlt key="e" className="mx-auto text-[20px] text-brand" />],
        }))} />
    </>
  );
}
