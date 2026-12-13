import { Suspense } from "react";
import { Card, PageTitle, fmtDate } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { listPacks } from "@/lib/admin-jc";
import { duplicate } from "./actions";

async function List() {
  const rows = await listPacks();
  return (
    <DataTable defaultSort={null}
      cols={["Code", "Campagne", "Type", "Opérations", "Ouverture", "Clôture", "Commandes", "Validées", ""].map((label) => ({ label }))}
      rows={rows.map((r) => ({
        key: r.id, search: `${r.slug} ${r.name} ${r.ops}`,
        sort: [r.slug, r.name, r.operation_category ?? "", r.ops, r.validity_start_date, r.validity_end_date, r.orders, r.validated, ""],
        cells: [<span key="s" className="label danger">{r.slug}</span>, r.name, (r.operation_category ?? "").toUpperCase(), r.ops,
          fmtDate(r.validity_start_date), fmtDate(r.validity_end_date), r.orders, r.validated,
          r.pack_version === 3 ? (
            <form key="f" action={duplicate}><input type="hidden" name="pack_id" value={r.id} />
              <button className="btn btn-sm btn-bleu-bordure" style={{ whiteSpace: "nowrap" }} title="Créer une copie de test ouverte"><i className="fa fa-copy" />Copie de test</button></form>
          ) : <small key="n" className="text-muted">ancien format</small>],
      }))} />
  );
}

async function Notice({ searchParams }: { searchParams: PageProps<"/catalogue/historique">["searchParams"] }) {
  const { copie } = await searchParams;
  if (!copie) return null;
  return (
    <div className="alert alert-success m-a">
      Copie <b>{String(copie)}</b> créée : elle est ouverte 30 jours (dates butoir à 21 jours) pour les mêmes adhérents.
      Passez par « Espace adhérent (test) » pour commander.
    </div>
  );
}

export default function Page({ searchParams }: PageProps<"/catalogue/historique">) {
  return (
    <>
      <PageTitle dot={false}>Campagnes de l&apos;historique</PageTitle>
      <Card title="Campagnes importées de l'outil d'origine">
        <Suspense><Notice searchParams={searchParams} /></Suspense>
        <div className="box-divider m-a-0" />
        <div className="table-responsive"><Suspense fallback={<p className="p-a">Chargement…</p>}><List /></Suspense></div>
      </Card>
    </>
  );
}
