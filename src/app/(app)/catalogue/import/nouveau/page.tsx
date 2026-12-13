import { Suspense } from "react";
import { Card, PageTitle } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { IMPORT_TYPES, importableOperations } from "@/lib/imports";
import { ImportForm } from "../ImportForm";

async function Form() {
  await requireAdmin();
  const ops = await importableOperations();
  const types = Object.entries(IMPORT_TYPES).map(([id, t]) => ({ id, label: t.label, cols: t.cols }));
  return <ImportForm types={types} ops={ops} />;
}

export default function Page() {
  return (
    <>
      <PageTitle dot={false}>Importation des données campagne</PageTitle>
      <Card title="Chargement d'un fichier CSV">
        <div className="box-divider m-a-0" />
        <div className="box-body">
          <Suspense fallback={<p className="p-a">Chargement…</p>}><Form /></Suspense>
        </div>
      </Card>
    </>
  );
}
