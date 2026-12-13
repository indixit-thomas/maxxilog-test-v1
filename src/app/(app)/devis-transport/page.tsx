import { Suspense } from "react";
import { FaDownload } from "react-icons/fa";
import { Card, PageTitle } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { listDevis } from "@/lib/devis";
import { ImportForm } from "./ImportForm";

async function List() {
  const rows = await listDevis();
  const v = (n: number | null) => (n == null ? "" : n.toLocaleString("fr-FR"));
  return (
    <DataTable cols={["Code Mag", "Nom Mag", "Tarif 1 palette", "Tarif 2 palettes", "Tarif 3 palettes", "Tarif 4 palettes et plus"].map((label) => ({ label }))}
      rows={rows.map((r) => ({
        key: r.store_id, search: `${r.code} ${r.name}`, sort: [r.code, r.name, r.t1, r.t2, r.t3, r.t4],
        cells: [r.code, r.name, v(r.t1), v(r.t2), v(r.t3), v(r.t4)],
      }))} />
  );
}

export default function Page() {
  return (
    <>
      <PageTitle dot={false}>Gestion des devis transport</PageTitle>
      <Card title="Gestion des devis transport" actions={<>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- téléchargement de fichier, pas une page */}
        <a href="/api/export/devis-transport" className="flex items-center gap-2 hover:underline"><FaDownload /> Export des devis transport</a>
        <ImportForm />
      </>}>
        <Suspense fallback={<p className="p-5">Chargement…</p>}><List /></Suspense>
      </Card>
    </>
  );
}
