"use client";
import Link from "next/link";
import { DataTable } from "@/components/DataTable";

export type LogRow = { id: number; at: string | null; subject: string | null; to: string | null; ok: boolean; member: string; has_email: boolean; has_sms: boolean; mode: string | null };
const fr = (d: string | null) => (d ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)} ${d.slice(11)}` : "");

export function LogTable({ rows }: { rows: LogRow[] }) {
  return (
    <DataTable defaultSort={null}
      cols={[{ label: "Date" }, { label: "Objet" }, { label: "Adhérent" }, { label: "Destinataire" }, { label: "Canal" }, { label: "Statut" }, { label: "", sortable: false }]}
      rows={rows.map((r) => {
        const status = !r.ok ? "Erreur" : r.mode === "simulation" ? "Simulé" : r.mode === "test" ? "Envoyé (test)" : "Envoyé";
        return {
          key: r.id, search: `${r.subject} ${r.to} ${r.member} ${status}`, sort: [r.at, r.subject, r.member, r.to, "", status, ""],
          cells: [fr(r.at), r.subject, r.member, <span key="t" style={{ wordBreak: "break-all" }}>{r.to}</span>,
            [r.has_email && "E-mail", r.has_sms && "SMS"].filter(Boolean).join(" + "),
            <span key="s" className={!r.ok ? "text-danger" : r.mode === "simulation" ? "text-info" : "text-green"}>{status}</span>,
            <Link key="v" href={`/communication/journal/${r.id}`} title="Voir"><i className="fa fa-fw fa-search text-muted text-lg" /></Link>],
        };
      })} />
  );
}
