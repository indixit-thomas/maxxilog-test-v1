import { Suspense } from "react";
import { FaDownload } from "react-icons/fa";
import { Card, PageTitle } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { getSocietes } from "@/lib/data";

async function T() {
  const rows = await getSocietes();
  return (
    <DataTable cols={[{ label: "Code" }, { label: "Nom" }, { label: "Siret" }, { label: "Nombre de magasins" }]}
      rows={rows.map(({ s, nbMagasins }) => ({ key: s.id, search: `${s.code} ${s.nom} ${s.siret}`, sort: [s.code, s.nom, s.siret, nbMagasins], cells: [s.code, s.nom, s.siret, nbMagasins] }))} />
  );
}
export default function Page() {
  return (<><PageTitle dot={false}>Gestion des sociétés</PageTitle>
    <Card className="mt-8" title="Gestion des sociétés" actions={<a href="/api/export/societes" className="flex items-center gap-2"><FaDownload className="text-gray-500" /> Export des sociétés</a>}>
      <Suspense fallback={<p className="p-6">Chargement…</p>}><T /></Suspense></Card></>);
}
