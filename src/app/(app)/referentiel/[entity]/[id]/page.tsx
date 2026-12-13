import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Card, PageTitle } from "@/components/ui";
import { getEntity, getOptions, getRow } from "@/lib/referentiel";
import { RefForm } from "./RefForm";

/** Titres des écrans d'origine : h1 de la page, h2 du cadre en création et en modification. */
const TITLES: Record<string, { h1: string; add: string; edit: string }> = {
  societes: { h1: "Gestion des sociétés", add: "Ajout d'une société", edit: "Gestion des sociétés" },
  magasins: { h1: "Gestion des magasins", add: "Ajout d'un magasin", edit: "Gestion des magasins" },
  "points-de-livraison": { h1: "Gestion des points de livraison", add: "Ajout d'un point de livraison", edit: "Modification d'un point de livraison" },
  repiquages: { h1: "Gestion des repiquages", add: "Ajout d'un repiquage", edit: "Modification d'un repiquage" },
  "contacts-externes": { h1: "Gestion des contacts externes", add: "Ajout d'un contact externe", edit: "Edition d'un contact externe" },
  options: { h1: "", add: "Ajout d'une nouvelle option", edit: "Modification d'une option" },
  "categories-options": { h1: "", add: "Ajout d'un nouveau type d'options", edit: "Modification d'un type d'options" },
};

async function Content({ params }: { params: Promise<{ entity: string; id: string }> }) {
  const { entity, id: raw } = await params;
  const e = getEntity(entity);
  if (!e) notFound();
  const id = raw === "nouveau" ? null : Number(raw);
  if (id !== null && !Number.isInteger(id)) notFound();
  const [row, options] = await Promise.all([id ? getRow(e, id) : null, getOptions()]);
  if (id && !row) notFound();
  const initial = row ?? Object.fromEntries(Object.entries(e.defaults).map(([k, v]) => [k, v as string | number | boolean | null]));
  const t = TITLES[e.slug];
  const title = t ? (row ? t.edit : t.add) : row ? `Modification ${e.singular}` : `Ajout ${e.singular}`;
  return (
    <>
      <PageTitle>{t?.h1 || title}</PageTitle>
      <Card title={title}>
        <div className="box-divider m-a-0" />
        <div className="box-body"><RefForm slug={e.slug} id={id} fields={e.fields} initial={initial} options={options} /></div>
      </Card>
    </>
  );
}

export default function Page({ params }: PageProps<"/referentiel/[entity]/[id]">) {
  return <Suspense fallback={<div className="padding">Chargement…</div>}><Content params={params} /></Suspense>;
}
