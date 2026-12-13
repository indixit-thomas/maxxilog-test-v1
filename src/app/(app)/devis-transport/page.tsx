import { Suspense } from "react";
import Link from "next/link";
import { Card, PageTitle } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { listDevis } from "@/lib/devis";

async function List() {
  const rows = await listDevis();
  const v = (n: number | null) => (n == null ? "" : String(n));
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
      <PageTitle>Gestion des devis transport</PageTitle>
      <Card title="Gestion des devis transport" actions={<>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- téléchargement de fichier, pas une page */}
        <a href="/api/export/devis-transport"><i className="fa fa-fw fa-download text-muted" /> <span>Export des devis transport</span></a>{" "}
        <Link href="/devis-transport/import"><i className="fa fa-fw fa-upload text-muted text-md m-l" /> <span>Import - Mise à jour des devis transport</span></Link>
      </>}>
        <div className="box-divider m-a-0" />
        <div className="table-responsive"><Suspense fallback={<p className="box-body">Chargement…</p>}><List /></Suspense></div>
      </Card>
    </>
  );
}
