import { Suspense } from "react";
import Link from "next/link";
import { fmtDate } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { Flash } from "@/components/orig/Flash";
import { listAllOperations, type OpListRow } from "@/lib/admin-operations";
import { today } from "@/lib/jc";

const packCell = (o: OpListRow) => (o.is_in_pack ? o.packs ?? "En attente" : "Non");

function OpsTable({ ops, current }: { ops: OpListRow[]; current: boolean }) {
  return (
    <div className="table-responsive box">
      <DataTable defaultSort={null}
        cols={[{ label: "Nom" }, { label: "Description" }, { label: "Slug" }, { label: "Pack" }, { label: "Date de début de validité" }, { label: "Date limite de commande" },
          { label: "Date limite demande livraison" }, { label: "Date de fin de validité" }, { label: "Commande", sortable: false }, { label: "Actions", sortable: false }]}
        rows={ops.map((o) => ({
          key: o.id, search: `${o.name} ${o.description ?? ""} ${o.slug} ${o.packs ?? ""}`,
          sort: [o.name, o.description, o.slug, packCell(o), o.start, o.order_deadline, o.delivery_request_deadline, o.end, "", ""],
          cells: [o.name, o.description ?? "", o.slug, packCell(o), fmtDate(o.start), fmtDate(o.order_deadline), fmtDate(o.delivery_request_deadline), fmtDate(o.end),
            <span key="c" style={{ whiteSpace: "nowrap" }}>
              {o.launched && <>
                <Link className="edit" href={`/operations/${encodeURIComponent(o.slug)}/etape-1`} title="Étape 1"><i className="fa fa-fw fa-cubes text-muted text-lg" /></Link>
                <Link className="edit" href={`/operations/${encodeURIComponent(o.slug)}/etape-2`} title="Étape 2"><i className="fa fa-fw fa-map-marker text-muted text-lg" /></Link>
                <Link className="edit" href={`/operations/${encodeURIComponent(o.slug)}/etape-3`} title="Étape 3"><i className="fa fa-fw fa-eur text-muted text-lg" /></Link>
                <Link className="edit" href={`/operations/${encodeURIComponent(o.slug)}/etape-4`} title="Étape 4"><i className="fa fa-fw fa-sliders text-muted text-lg" /></Link>
              </>}
            </span>,
            <span key="a" style={{ whiteSpace: "nowrap" }}>
              <Link className="edit" href={`/catalogue/operations/${o.id}`} title="Modifier"><i className="fa fa-fw fa-pencil text-warn text-lg" /></Link>
              {!current && o.canceled && <span className="text-muted"> annulée</span>}
            </span>] }))} />
    </div>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id}>
      <div className="row"><div className="col-12">
        <h2>{title}</h2>
        <div className="box p-a-lg"><div className="row"><div className="col-12">{children}</div></div></div>
      </div></div>
    </section>
  );
}

async function Tables() {
  const [ops, d] = [await listAllOperations(), today()];
  const enCours = ops.filter((o) => !o.canceled && (!o.end || o.end >= d));
  const terminees = ops.filter((o) => !enCours.includes(o));
  return (
    <>
      <Section id="ope-cours" title="Opérations en cours"><OpsTable ops={enCours} current /></Section>
      <Section id="ope-termine" title="Opérations terminées"><OpsTable ops={terminees} current={false} /></Section>
    </>
  );
}

export default function Page() {
  return (
    <div id="page-operations" className="padding">
      <div className="row"><div className="col-12"><h1>Gestion des opérations catalogues</h1></div></div>
      <Flash />
      <Suspense fallback={<p className="p-a">Chargement…</p>}><Tables /></Suspense>
    </div>
  );
}
