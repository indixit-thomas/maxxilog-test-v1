import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageTitle } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { getEntity, listRows, type Entity } from "@/lib/referentiel";
import { RefImport } from "./RefImport";

type Col = Entity["list"]["cols"][number];

function cell(c: Col, v: unknown) {
  if (c.kind === "bool") return v ? "Oui" : "Non";
  if (c.kind === "switch") return <label className="md-switch"><input type="checkbox" className="has-value" disabled checked={!!v} readOnly /><i className="green" /></label>;
  if (c.kind === "html") return <span dangerouslySetInnerHTML={{ __html: String(v ?? "") }} />;
  if (c.kind === "price") return v == null || v === "" ? "" : Number(v).toFixed(5);
  return v == null ? "" : String(v);
}

async function Table({ e }: { e: Entity }) {
  const rows = await listRows(e);
  const { cols, icon } = e.list;
  return (
    <DataTable
      cols={[...cols.map((c) => ({ label: c.label, sortable: c.kind !== "switch" })), { label: e.list.band ? "Action" : "", sortable: false }]}
      rows={rows.map((r) => ({
        key: r.id,
        search: cols.map((c) => (c.kind ? "" : String(r[c.key] ?? ""))).join(" "),
        sort: [...cols.map((c) => (c.kind === "bool" || c.kind === "switch" ? (r[c.key] ? 1 : 0) : (r[c.key] as string | number | null))), ""],
        cells: [...cols.map((c) => cell(c, r[c.key])),
          <Link key="e" className="edit" href={`/referentiel/${e.slug}/${r.id}`} title="Modifier">
            <i className={icon === "fa-search" ? "fa fa-search" : icon === "fa-pencil" ? "fa fa-fw fa-pencil text-warn text-lg" : "fa fa-fw fa-edit text-muted text-lg m-l"} />
          </Link>],
      }))} />
  );
}

async function Content({ params }: { params: Promise<{ entity: string }> }) {
  const { entity } = await params;
  const e = getEntity(entity);
  if (!e) notFound();
  const l = e.list;
  const table = <Suspense fallback={<p className="p-a">Chargement…</p>}><Table e={e} /></Suspense>;
  if (l.band) return (
    <div id="page-operations" className="padding">
      <div className="row"><div className="col-12"><h1>{l.h1}</h1></div></div>
      <section><div className="row"><div className="col-12">
        <h2>{l.h2}</h2>
        <div className="box p-a-lg">
          <p><Link className="btn btn-bleu-bordure" href={`/referentiel/${e.slug}/nouveau`}><i className="fa fa-plus-circle" />{l.add}</Link></p>
          <div className="table-responsive box">{table}</div>
        </div>
      </div></div></section>
    </div>
  );
  return (
    <>
      <PageTitle>{l.h1}</PageTitle>
      <div className="padding">
        <div className="box">
          <div className="box-header row">
            <div className="col-md-4"><h2>{l.h2}</h2></div>
            <div className="col-md-8 text-right">
              {l.add && <Link href={`/referentiel/${e.slug}/nouveau`}><i className="fa fa-fw fa-plus text-muted text-md m-l" /> <span>{l.add}</span></Link>}{" "}
              {l.exportLabel && <a href={`/api/export/${e.slug}`}><i className="fa fa-fw fa-download text-muted text-md m-l" /> <span>{l.exportLabel}</span></a>}{" "}
              {l.importLabel && <RefImport slug={e.slug} label={l.importLabel} />}
            </div>
          </div>
          {table}
        </div>
      </div>
    </>
  );
}

export default function Page({ params }: PageProps<"/referentiel/[entity]">) {
  return <Suspense fallback={<p className="p-a">Chargement…</p>}><Content params={params} /></Suspense>;
}
