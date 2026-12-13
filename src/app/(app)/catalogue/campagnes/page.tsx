import { Suspense } from "react";
import Link from "next/link";
import { fmtDate } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { Flash } from "@/components/orig/Flash";
import { listAdminPacks, listClosedLegacyOps } from "@/lib/admin-packs";
import { DeletePack } from "./DeletePack";

const exp = (slug: string, etape: number) => `/api/export/${encodeURIComponent(slug)}?etape=${etape}`;

/** Section à bandeau bleu (pack_admin/index.html.twig). */
function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id}>
      <div className="row"><div className="col-12">
        <h2>{title}</h2>
        <div className="box p-a-lg"><div className="row">{children}</div></div>
      </div></div>
    </section>
  );
}

async function Tables() {
  const [{ enCours, terminees }, legacy] = await Promise.all([listAdminPacks(), listClosedLegacyOps()]);
  return (
    <>
      <Section id="pack-cours" title="Campagnes en cours">
        <div className="intro col-12 m-b-md"><div className="row"><div className="col-md-12">
          <p><Link className="btn btn-bleu-bordure" href="/catalogue/campagnes/nouvelle"><i className="fa fa-plus-circle" />Ajouter une campagne</Link></p>
        </div></div></div>
        <div className="table-responsive box">
          <DataTable cols={[{ label: "Nom" }, { label: "Slug" }, { label: "Opérations" }, { label: "Date de début" }, { label: "Date de fin" }, { label: "Commandes" }, { label: "Actions", sortable: false }]}
            rows={enCours.map((p) => ({
              key: p.id, search: `${p.name} ${p.slug} ${p.ops.map((o) => `${o.slug} ${o.name}`).join(" ")}`,
              sort: [p.name, p.slug, "", p.validity_start_date, p.validity_end_date, p.validated, ""],
              cells: [p.name, p.slug,
                <ul key="o">{p.ops.map((o) => <li key={o.id}><Link href={`/operations/${encodeURIComponent(o.slug)}/etape-1`}>{o.slug} - {o.name}</Link></li>)}</ul>,
                fmtDate(p.validity_start_date), fmtDate(p.validity_end_date), `${p.validated} / ${p.members}`,
                <span key="a" style={{ whiteSpace: "nowrap" }}>
                  <Link className="edit" href={`/catalogue/campagnes/${p.id}`} title="Modifier la campagne"><i className="fa fa-fw fa-pencil text-warn text-lg" /></Link>
                  <Link className="edit" href={`/catalogue/campagnes/${p.id}/operations`} title="Opérations de la campagne"><i className="fa fa-fw fa-list text-warn text-lg" /></Link>
                  {p.orders === 0 && <DeletePack id={p.id} />}
                </span>],
            }))} />
        </div>
      </Section>
      <Section id="pack-termine" title="Campagnes terminées">
        <div className="table-responsive box">
          <DataTable cols={[{ label: "Nom" }, { label: "Slug" }, { label: "Opération" }, { label: "Date de début" }, { label: "Date de fin" }, { label: "Exports", sortable: false }]}
            rows={terminees.map((p) => {
              const main = p.ops[0]?.slug;
              return {
                key: p.id, search: `${p.name} ${p.slug} ${p.ops.map((o) => `${o.slug} ${o.name}`).join(" ")}`,
                sort: [p.name, p.slug, "", p.validity_start_date, p.validity_end_date, ""],
                cells: [p.name, p.slug,
                  <ul key="o" className="list-unstyled">{p.ops.map((o) => (
                    <li key={o.id}><a href={exp(o.slug, 1)} title="Export étape 1"><i className="fa fa-fw fa-cubes text-warn text" /></a>{o.slug} - {o.name}</li>
                  ))}</ul>,
                  fmtDate(p.validity_start_date), fmtDate(p.validity_end_date),
                  main ? (
                    <span key="e" style={{ whiteSpace: "nowrap" }}>
                      <a href={exp(main, 1)} title="Export étape 1 : commandes"><i className="fa fa-fw fa-cubes text-warn text-lg" /></a>
                      <a href={exp(main, 2)} title="Export étape 2 : livraisons"><i className="fa fa-fw fa-map-marker text-warn text-lg" /></a>
                      <a href={exp(main, 3)} title="Export étape 3 : facturation"><i className="fa fa-fw fa-eur text-warn text-lg" /></a>
                      <a href={exp(main, 4)} title="Export étape 4 : livraisons cadencées"><i className="fa fa-fw fa-truck text-warn text-lg" /></a>
                      <a href={exp(main, 5)} title="Export étape 5 : options"><i className="fa fa-fw fa-newspaper-o text-warn text-lg" /></a>
                    </span>
                  ) : ""],
              };
            })} />
        </div>
      </Section>
      <Section id="ope-termine" title="Opérations hors campagne terminées">
        <div className="table-responsive box">
          <DataTable defaultSort={null}
            cols={["Nom", "Description", "Slug", "Pack", "Date de début de validité", "Date limite de commande", "Date limite demande livraison", "Date de fin de validité"].map((label) => ({ label }))}
            rows={legacy.map((o) => ({
              key: o.id, search: `${o.name} ${o.description ?? ""} ${o.slug}`,
              sort: [o.name, o.description, o.slug, o.packs, o.start, o.order_deadline, o.delivery_request_deadline, o.end],
              cells: [o.name, o.description ?? "", o.slug, o.is_in_pack ? (o.packs ?? "En attente") : "Non",
                fmtDate(o.start), fmtDate(o.order_deadline), fmtDate(o.delivery_request_deadline), fmtDate(o.end)],
            }))} />
        </div>
      </Section>
    </>
  );
}

export default function Page() {
  return (
    <div id="page-operations" className="padding">
      <div className="row"><div className="col-12"><h1>Gestion des Campagnes</h1></div></div>
      <Flash />
      <Suspense fallback={<p className="p-a">Chargement…</p>}><Tables /></Suspense>
    </div>
  );
}
