import { Suspense } from "react";
import Link from "next/link";
import { PageTitle } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { Flash } from "@/components/orig/Flash";
import { requireAdmin } from "@/lib/auth";
import { audiences } from "@/lib/news";
import { listStrategies } from "@/lib/strategy";

const sortKey = (d: string) => d.replace(/^(\d\d)\/(\d\d)\/(\d{4}) (.*)$/, "$3$2$1 $4");

async function Table() {
  await requireAdmin();
  const rows = await listStrategies();
  return (
    <DataTable defaultSort={0}
      cols={[{ label: "#" }, { label: "Titre" }, { label: "Début" }, { label: "Fin" }, { label: "Cible" }, { label: "", sortable: false }, { label: "", sortable: false }]}
      rows={rows.map((s) => ({
        key: s.id,
        search: `${s.id} ${s.title} ${s.start_dt} ${s.end_dt} ${audiences(s).join(", ")}`,
        sort: [Number(s.id), s.title, sortKey(s.start_dt), sortKey(s.end_dt), audiences(s).join(", "), "", ""],
        cells: [s.id, s.title, <span key="d1" style={{ whiteSpace: "nowrap" }}>{s.start_dt}</span>, <span key="d2" style={{ whiteSpace: "nowrap" }}>{s.end_dt}</span>, audiences(s).join(", "),
          <Link key="s" href={`/communication/strategie/${s.id}`} title="Voir"><i className="fa fa-fw fa-search text-muted text-lg" /></Link>,
          <Link key="e" href={`/communication/strategie/${s.id}/modifier`} title="Modifier"><i className="fa fa-fw fa-edit text-muted text-lg m-l" /></Link>],
      }))} />
  );
}

export default function Page() {
  return (
    <>
      <PageTitle>Gestion des stratégies de communication</PageTitle>
      <div className="padding">
        <div className="box">
          <div className="box-header row">
            <div className="col-md-6"><h2>Gestion des stratégies de communication</h2></div>
            <div className="col-md-6 text-right">
              <Link href="/communication/strategie/nouveau"><i className="fa fa-fw fa-plus text-muted text-md m-l" /> <span>Ajouter une stratégie de communication</span></Link>
            </div>
          </div>
          <Flash />
          <Suspense fallback={<p className="p-a">Chargement…</p>}><Table /></Suspense>
        </div>
      </div>
    </>
  );
}
