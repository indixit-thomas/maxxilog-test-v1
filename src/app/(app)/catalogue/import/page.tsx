import { Suspense } from "react";
import Link from "next/link";
import { Card, PageTitle } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { requireAdmin } from "@/lib/auth";
import { importHistory } from "@/lib/imports";
import { VisualImport } from "./VisualImport";
import { GuideUpload } from "./GuideUpload";
import { guideInfo } from "@/lib/guide";
import { q } from "@/lib/jc";

async function History() {
  await requireAdmin();
  const rows = await importHistory();
  return (
    <div className="table-responsive">
      <DataTable defaultSort={null}
        cols={[{ label: "#" }, { label: "Opération" }, { label: "Type" }, { label: "Nombre de lignes" }, { label: "Nombre en succès" }, { label: "Nombre en erreur" }, { label: "Date" }]}
        rows={rows.map((r) => ({
          key: r.id, search: `${r.slug ?? ""} ${r.op ?? ""} ${r.type}`,
          sort: [r.id, r.slug, r.type, r.nb_line, r.nb_success, r.nb_error, r.ts],
          cells: [r.id, <span key="o" title={[r.op, r.pack].filter(Boolean).join(" — ")}>{r.slug ?? ""}</span>, r.type, r.nb_line, r.nb_success,
            <span key="e" className={Number(r.nb_error) ? "text-danger" : undefined}>{r.nb_error}</span>, r.date] }))} />
    </div>
  );
}

async function VisualStatus() {
  await requireAdmin();
  const [r] = await q<{ total: number; missing: number }>(
    `select count(distinct o.image)::int total, count(distinct o.image) filter (where v.name is null)::int missing
       from jc.operations o left join public.visuals v on v.name = o.image where o.image is not null`);
  return <p>
    Visuels de l&apos;historique : <strong>{r.total - r.missing} / {r.total}</strong> présents.{r.missing ? ` Il en manque ${r.missing} : envoyez les fichiers du dossier « public/images/uploads/operations/images » de l'ancien outil, sans les renommer.` : ""}
  </p>;
}

async function GuideStatus() {
  await requireAdmin();
  const g = await guideInfo();
  return <p>
    {g.parts ? <>Guide en ligne : {(g.size / 1024 / 1024).toFixed(1).replace(".", ",")} Mo, envoyé le {g.at}. <a href="/guide">Télécharger</a></>
      : "Aucun guide en ligne : le lien « Guide PDF » de l'accueil adhérent ne fonctionne pas encore. Envoyez le fichier « public/docs/Guide USER Appli V1.0.pdf » de l'ancien outil."}
  </p>;
}

const Loading = () => <p className="p-a">Chargement…</p>;

export default function Page() {
  return (
    <>
      <PageTitle dot={false}>Importation des données campagne</PageTitle>
      <Card title="Importation des données campagne"
        actions={<Link href="/catalogue/import/nouveau"><i className="fa fa-fw fa-plus text-muted text-md m-l" /><span>Ajouter un fichier</span></Link>}>
        <div className="box-divider m-a-0" />
        <Suspense fallback={<Loading />}><History /></Suspense>
      </Card>
      <Card title="Visuels de couverture de l'historique">
        <div className="box-divider m-a-0" />
        <div className="box-body">
          <Suspense fallback={<Loading />}><VisualStatus /></Suspense>
          <VisualImport />
          <p className="text-muted m-a-0">Pour une nouvelle opération, ajoutez le visuel directement dans sa fiche (Catalogue → Gestion des campagnes → opérations).</p>
        </div>
      </Card>
      <Card title="Guide utilisateur (PDF)">
        <div className="box-divider m-a-0" />
        <div className="box-body">
          <Suspense fallback={<Loading />}><GuideStatus /></Suspense>
          <GuideUpload />
        </div>
      </Card>
    </>
  );
}
