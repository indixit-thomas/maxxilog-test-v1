import { Suspense } from "react";
import Link from "next/link";
import { Card, PageTitle, fmtDate } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { getOperationsByCampagne } from "@/lib/data";

async function T() {
  const ops = await getOperationsByCampagne();
  return (
    <DataTable cols={[{ label: "Slug" }, { label: "Nom" }, { label: "Description" }, { label: "Début validité" }, { label: "Limite commande" }, { label: "Fin validité" }, { label: "" }]}
      rows={ops.map((o) => ({ key: o.id, search: `${o.slug} ${o.nom} ${o.description ?? ""}`, sort: [o.slug, o.nom, o.description, o.dateDebutValidite, o.dateLimiteCommande, o.dateFinValidite, ""],
        cells: [o.slug, o.nom, o.description, fmtDate(o.dateDebutValidite), fmtDate(o.dateLimiteCommande), fmtDate(o.dateFinValidite),
          o.campagneId ? <Link key="l" href={`/operations/${o.slug}/etape-1`} className="text-brand hover:underline">Commandes</Link> : ""] }))} />
  );
}
export default function Page() {
  return (<><PageTitle dot={false}>Liste des opérations</PageTitle>
    <Card title="Liste des opérations"><Suspense fallback={<p className="p-6">Chargement…</p>}><T /></Suspense></Card></>);
}
