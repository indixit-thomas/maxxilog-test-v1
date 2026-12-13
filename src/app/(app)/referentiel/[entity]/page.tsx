import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FaDownload, FaPencilAlt, FaPlusCircle } from "react-icons/fa";
import { Card, PageTitle } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { getEntity, listRows, type Entity } from "@/lib/referentiel";
import { RefImport } from "./RefImport";

/** Colonnes de la liste : les champs courts du formulaire, puis les colonnes calculées. */
function listCols(e: Entity) {
  const hidden = new Set(["comment", "store_codes", "open_hours", "is_main", "company_id", "delivery_point_type_id", "repiquage_type_id",
    "civility_id", "roles", "fax", "description", "option_category_id", ...(e.slug === "contacts-externes" ? [] : ["email"])]);
  return [
    ...e.fields.filter((f) => !hidden.has(f.name)).map((f) => ({ key: f.name, label: f.label, bool: f.type === "bool" })),
    ...e.extra.map((x) => ({ key: x.key, label: x.label, bool: false })),
  ];
}

async function Table({ e, inactifs }: { e: Entity; inactifs: boolean }) {
  const rows = (await listRows(e)).filter((r) => inactifs || r.is_active !== false);
  const cols = listCols(e);
  const show = (v: unknown, bool: boolean) => (bool ? (v ? "Oui" : "Non") : v == null ? "" : String(v));
  return (
    <DataTable
      cols={[...cols.map((c) => ({ label: c.label })), { label: "", sortable: false }]}
      rows={rows.map((r) => ({
        key: r.id, search: cols.map((c) => show(r[c.key], c.bool)).join(" "),
        sort: [...cols.map((c) => (c.bool ? (r[c.key] ? 1 : 0) : (r[c.key] as string | number | null))), ""],
        cells: [...cols.map((c) => <span key={c.key} className={c.key === "store_codes" || c.key === "members" ? "block max-w-[260px] text-[12px]" : ""}>{show(r[c.key], c.bool)}</span>),
          <Link key="e" href={`/referentiel/${e.slug}/${r.id}`} title="Modifier" className="text-[18px] text-[#f5b800]"><FaPencilAlt /></Link>],
      }))} />
  );
}

async function Content({ params, searchParams }: { params: Promise<{ entity: string }>; searchParams: Promise<{ inactifs?: string }> }) {
  const [{ entity }, sp] = await Promise.all([params, searchParams]);
  const e = getEntity(entity);
  if (!e) notFound();
  const inactifs = sp.inactifs === "1";
  return (
    <>
      <PageTitle dot={false}>{e.title}</PageTitle>
      <Card className="mt-8" title={e.title} actions={<>
        <Link href={`/referentiel/${e.slug}/nouveau`} className="flex items-center gap-2"><FaPlusCircle className="text-gray-500" /> Ajouter {e.singular}</Link>
        <a href={`/api/export/${e.slug}`} className="flex items-center gap-2"><FaDownload className="text-gray-500" /> Export</a>
        <RefImport slug={e.slug} label="Import - Mise à jour" />
      </>}>
        <p className="px-6 pt-4 text-[13px]">
          {e.fields.some((f) => f.name === "is_active") && <Link className="text-brand underline" href={inactifs ? `/referentiel/${e.slug}` : `/referentiel/${e.slug}?inactifs=1`}>
            {inactifs ? "Masquer les éléments inactifs" : "Afficher aussi les éléments inactifs"}</Link>}
          <span className="ml-4 text-gray-500">L&apos;import accepte le fichier d&apos;export modifié : les lignes sont reconnues par leur {(e.fields.find((f) => f.name === (e.key ?? "code"))?.label ?? "code").toLowerCase()} (mise à jour), les nouvelles sont créées.</span>
        </p>
        <Suspense fallback={<p className="p-6">Chargement…</p>}><Table e={e} inactifs={inactifs} /></Suspense>
      </Card>
    </>
  );
}

export default function Page({ params, searchParams }: PageProps<"/referentiel/[entity]">) {
  return <Suspense fallback={<p className="bg-white p-8">Chargement…</p>}><Content params={params} searchParams={searchParams as Promise<{ inactifs?: string }>} /></Suspense>;
}
