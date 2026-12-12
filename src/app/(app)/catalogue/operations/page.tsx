import { Suspense } from "react";
import Link from "next/link";
import { Card, PageTitle, fmtDate } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { listAllOperations } from "@/lib/admin-operations";

async function T() {
  const ops = await listAllOperations();
  return (
    <DataTable cols={[{ label: "Slug" }, { label: "Nom" }, { label: "Campagne" }, { label: "Début validité" }, { label: "Fin validité" }, { label: "", sortable: false }]}
      rows={ops.map((o) => ({ key: o.id, search: `${o.slug} ${o.name} ${o.pack ?? ""}`, sort: [o.slug, o.name, o.pack, o.validity_start_date, o.validity_end_date, ""],
        cells: [o.slug, o.name, o.pack ?? "—", fmtDate(o.validity_start_date), fmtDate(o.validity_end_date),
          <span key="l" className="flex gap-4">
            <Link href={`/catalogue/operations/${o.id}`} className="text-brand hover:underline">Modifier</Link>
            {o.pack && <Link href={`/operations/${o.slug}/etape-1`} className="text-brand hover:underline">Commandes</Link>}
          </span>] }))} />
  );
}
export default function Page() {
  return (<><PageTitle dot={false}>Liste des opérations</PageTitle>
    <Card title="Liste des opérations"><Suspense fallback={<p className="p-6">Chargement…</p>}><T /></Suspense></Card></>);
}
