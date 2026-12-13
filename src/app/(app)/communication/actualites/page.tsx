import { Suspense } from "react";
import Link from "next/link";
import { PageTitle } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { Flash } from "@/components/orig/Flash";
import { requireAdmin } from "@/lib/auth";
import { audiences, listNews } from "@/lib/news";

const sortKey = (d: string) => d.replace(/^(\d\d)\/(\d\d)\/(\d{4}) (.*)$/, "$3$2$1 $4");

async function Table() {
  await requireAdmin();
  const rows = await listNews();
  return (
    <DataTable defaultSort={0}
      cols={[{ label: "#" }, { label: "Titre" }, { label: "Début" }, { label: "Fin" }, { label: "Cible" }, { label: "Mise en avant" }, { label: "Urgent" }, { label: "", sortable: false }, { label: "", sortable: false }]}
      rows={[...rows].reverse().map((n) => ({
        key: n.id,
        search: `${n.id} ${n.title} ${n.start_dt} ${n.end_dt} ${audiences(n).join(", ")}`,
        sort: [Number(n.id), n.title, sortKey(n.start_dt), sortKey(n.end_dt), audiences(n).join(", "), n.is_promoted ? 1 : 0, n.is_urgent ? 1 : 0, "", ""],
        cells: [n.id, n.title, <span key="d1" style={{ whiteSpace: "nowrap" }}>{n.start_dt}</span>, <span key="d2" style={{ whiteSpace: "nowrap" }}>{n.end_dt}</span>, audiences(n).join(", "), n.is_promoted ? "Oui" : "Non", n.is_urgent ? "Oui" : "Non",
          <Link key="s" href={`/communication/actualites/${n.id}`} title="Voir"><i className="fa fa-fw fa-search text-muted text-lg" /></Link>,
          <Link key="e" href={`/communication/actualites/${n.id}/modifier`} title="Modifier"><i className="fa fa-fw fa-edit text-muted text-lg m-l" /></Link>],
      }))} />
  );
}

export default function Page() {
  return (
    <>
      <PageTitle>Gestion des messages d&apos;accueil</PageTitle>
      <div className="padding">
        <div className="box">
          <div className="box-header row">
            <div className="col-md-6"><h2>Gestion des messages d&apos;accueil</h2></div>
            <div className="col-md-6 text-right">
              <Link href="/communication/actualites/nouveau"><i className="fa fa-fw fa-plus text-muted text-md m-l" /> <span>Ajouter un message d&apos;accueil</span></Link>
            </div>
          </div>
          <Flash />
          <Suspense fallback={<p className="p-a">Chargement…</p>}><Table /></Suspense>
        </div>
      </div>
    </>
  );
}
