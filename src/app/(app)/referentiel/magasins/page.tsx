import { Suspense } from "react";
import { FaDownload, FaUpload, FaSearch } from "react-icons/fa";
import { Card, PageTitle } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { getMagasins } from "@/lib/data";

async function T() {
  const rows = await getMagasins();
  return (
    <DataTable cols={[{ label: "Code" }, { label: "Siret" }, { label: "Dénomination" }, { label: "Adresse" }, { label: "Code postal" }, { label: "Ville" }, { label: "Téléphone" }, { label: "Fax" }, { label: "", sortable: false }]}
      rows={rows.map((m) => ({ key: m.id, search: Object.values(m).join(" "), sort: [m.code, m.siret, m.denomination, m.adresse, m.codePostal, m.ville, m.telephone, m.fax, ""],
        cells: [m.code, m.siret, m.denomination, m.adresse, m.codePostal, m.ville, m.telephone, m.fax, <FaSearch key="s" className="text-[#222]" />] }))} />
  );
}
export default function Page() {
  return (<><PageTitle dot={false}>Gestion des magasins</PageTitle>
    <Card className="mt-8" title="Gestion des magasins" actions={<>
      <a href="/api/export/magasins" className="flex items-center gap-2"><FaDownload className="text-gray-500" /> Export des magasins</a>
      <span className="flex items-center gap-2"><FaUpload className="text-gray-500" /> Import - Mise à jour des magasins</span></>}>
      <Suspense fallback={<p className="p-6">Chargement…</p>}><T /></Suspense></Card></>);
}
