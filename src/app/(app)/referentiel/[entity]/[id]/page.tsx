import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Card, PageTitle } from "@/components/ui";
import { getEntity, getOptions, getRow } from "@/lib/referentiel";
import { RefForm } from "../RefForm";

async function Content({ params }: { params: Promise<{ entity: string; id: string }> }) {
  const { entity, id: raw } = await params;
  const e = getEntity(entity);
  if (!e) notFound();
  const id = raw === "nouveau" ? null : Number(raw);
  if (id !== null && !Number.isInteger(id)) notFound();
  const [row, options] = await Promise.all([id ? getRow(e, id) : null, getOptions()]);
  if (id && !row) notFound();
  const initial = row ?? Object.fromEntries(Object.entries(e.defaults).map(([k, v]) => [k, v as string | number | boolean | null]));
  const title = row ? `Modifier ${e.singular.replace(/^une? /, "")} ${row[e.key ?? "code"]}` : `Ajouter ${e.singular}`;
  return (
    <>
      <PageTitle dot={false}>{e.title}</PageTitle>
      <Card className="mt-8" title={title}>
        <RefForm slug={e.slug} id={id} fields={e.fields} initial={initial} options={options} />
      </Card>
    </>
  );
}

export default function Page({ params }: PageProps<"/referentiel/[entity]/[id]">) {
  return <Suspense fallback={<p className="bg-white p-8">Chargement…</p>}><Content params={params} /></Suspense>;
}
