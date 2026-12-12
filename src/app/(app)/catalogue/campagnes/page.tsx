import { Suspense } from "react";
import Link from "next/link";
import { FaPlusCircle, FaPencilAlt, FaCubes, FaMapMarkerAlt, FaEuroSign, FaNewspaper, FaListUl } from "react-icons/fa";
import { Band, PageTitle, fmtDate } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { listAdminPacks, type PackListRow } from "@/lib/admin-packs";

const Y = "text-[#f5b800]";
const TYPES: Record<string, string> = { A: "A", B: "B", C: "C · Engagement", D: "D · Affectation" };

function Exports({ slug }: { slug: string }) {
  return (
    <span className={`flex gap-3 text-[18px] ${Y}`}>
      <a href={`/api/export/${slug}?etape=1`} title="Commandes"><FaCubes /></a>
      <a href={`/api/export/${slug}?etape=2`} title="Livraisons"><FaMapMarkerAlt /></a>
      <a href={`/api/export/${slug}?etape=3`} title="Facturation"><FaEuroSign /></a>
      <a href={`/api/export/${slug}?etape=6`} title="Récapitulatif"><FaNewspaper /></a>
    </span>
  );
}

const Ops = ({ p }: { p: PackListRow }) => (
  <ul className="space-y-1">
    {p.ops.map((o) => <li key={o.id}><Link href={`/operations/${o.slug}/etape-1`} className="hover:underline">{o.slug} - {o.name}</Link></li>)}
    {!p.ops.length && <li className="text-gray-400">Aucune opération</li>}
  </ul>
);

async function Tables() {
  const { enCours, terminees } = await listAdminPacks();
  return (
    <>
      <section className="bg-white">
        <Band>Campagnes en cours</Band>
        <div className="px-8 py-10">
          <Link href="/catalogue/campagnes/nouvelle" className="btn-outline mb-8 ml-2 text-[14px]"><FaPlusCircle /> Ajouter une campagne</Link>
          <DataTable cols={[{ label: "Nom" }, { label: "Slug" }, { label: "Type" }, { label: "Opérations" }, { label: "Date de début" }, { label: "Date de fin" }, { label: "Commandes validées" }, { label: "Actions", sortable: false }]}
            rows={enCours.map((p) => ({
              key: p.id, search: `${p.name} ${p.slug} ${p.ops.map((o) => o.slug).join(" ")}`,
              sort: [p.name, p.slug, p.operation_category, "", p.validity_start_date, p.validity_end_date, p.validated, ""],
              cells: [p.name, p.slug, TYPES[p.operation_category ?? ""] ?? "—", <Ops key="o" p={p} />, fmtDate(p.validity_start_date), fmtDate(p.validity_end_date),
                `${p.validated} / ${p.members}`,
                <span key="a" className={`flex gap-3 text-[20px] ${Y}`}>
                  <Link href={`/catalogue/campagnes/${p.id}`} title="Modifier la campagne"><FaPencilAlt /></Link>
                  <Link href={`/catalogue/campagnes/${p.id}/operations`} title="Opérations de la campagne"><FaListUl /></Link>
                </span>],
            }))} />
        </div>
      </section>
      <section className="mt-5 bg-white">
        <Band>Campagnes terminées</Band>
        <div className="px-8 py-10">
          <DataTable cols={[{ label: "Nom" }, { label: "Slug" }, { label: "Opérations" }, { label: "Date de début" }, { label: "Date de fin" }, { label: "Commandes validées" }, { label: "Exports", sortable: false }]}
            rows={terminees.map((p) => ({
              key: p.id, search: `${p.name} ${p.slug} ${p.ops.map((o) => o.slug).join(" ")}`,
              sort: [p.name, p.slug, "", p.validity_start_date, p.validity_end_date, p.validated, ""],
              cells: [p.name, p.slug, <Ops key="o" p={p} />, fmtDate(p.validity_start_date), fmtDate(p.validity_end_date), `${p.validated} / ${p.members}`,
                <div key="e" className="space-y-2">{p.ops.map((o) => <div key={o.id} className="flex items-center gap-2"><span className="w-[90px] truncate text-[12px]">{o.slug}</span><Exports slug={o.slug} /></div>)}</div>],
            }))} />
        </div>
      </section>
    </>
  );
}

export default function Page() {
  return (
    <>
      <PageTitle>Gestion des Campagnes</PageTitle>
      <Suspense fallback={<p className="bg-white p-8">Chargement…</p>}><Tables /></Suspense>
    </>
  );
}
