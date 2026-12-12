import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FaDownload } from "react-icons/fa";
import { PageTitle, Soon } from "@/components/ui";
import { Gauge } from "@/components/Gauge";
import { getCommandes, getOperation } from "@/lib/data";
import { STATUTS_COMMANDE } from "@/db/schema";
import { Commandes } from "./Commandes";

const ETAPES: Record<string, string> = {
  "etape-1": "Étape 1 : Gestion des Commandes et Relances",
  "etape-2": "Étape 2 : Gestion des Livraisons",
  "etape-3": "Étape 3 : Gestion des Préférences de Facturation",
  "etape-4": "Étape 4 : Gestion des livraisons cadencées",
  "etape-6": "Étape 6 : Récapitulatif des commandes",
};

async function Content({ params }: { params: Promise<{ slug: string; etape: string }> }) {
  const { slug, etape } = await params;
  if (!ETAPES[etape]) notFound();
  const data = await getOperation(slug);
  if (!data) notFound();
  const { op, campagne } = data;
  if (etape !== "etape-1") return (<><PageTitle>{ETAPES[etape]}</PageTitle><Soon what={`${ETAPES[etape]} — ${op.nom}`} /></>);
  const rows = await getCommandes(op.id);
  const adh = new Set(rows.map((r) => `${r.nom}${r.prenoms}`)).size;
  const done = new Set(rows.filter((r) => r.statut === "Ordres passés").map((r) => `${r.nom}${r.prenoms}`)).size;
  const exportBtn = <a href={`/api/export/${op.slug}?etape=1`} className="btn-outline text-[14px]"><FaDownload /> Exporter les Commandes et Relances</a>;
  return (
    <>
      <PageTitle>{ETAPES[etape]}</PageTitle>
      <div className="bg-white px-10 pt-12 pb-12">
        <div className="mx-10 border-y border-gray-100 py-2">
          {op.couverture && <img src={op.couverture} alt="" className="h-[200px] w-[200px] object-cover" />}
          <p className="mt-4 mb-2 text-[24px]">{op.nom}</p>
        </div>
        <div className="mt-4 flex flex-wrap justify-between">
          <div className="space-y-7">
            {campagne && <p><span className="badge-red">Campagne {campagne.nom}</span></p>}
            {exportBtn}
          </div>
          <div className="w-[700px] text-center">
            <p className="text-[15px] font-semibold text-brand">AVANCEMENT ÉTAPE 1</p>
            <div className="mt-6"><Gauge pct={adh ? Math.round((done / adh) * 100) : 0} size={150} /></div>
          </div>
        </div>
        <section className="mt-12 border border-gray-100">
          <h2 className="px-4 pt-8 pb-6 text-[24px]">Gestion des commandes par adhérents</h2>
          <Commandes rows={rows} statuts={[...STATUTS_COMMANDE]} />
        </section>
        <div className="mt-10 text-center">{exportBtn}<br /><Link href="/tableau-de-bord" className="mt-8 inline-block text-[15px] text-brand underline">Retour au tableau de bord</Link></div>
      </div>
    </>
  );
}

export default function Page({ params }: PageProps<"/operations/[slug]/[etape]">) {
  return <Suspense fallback={<p className="bg-white p-8">Chargement…</p>}><Content params={params} /></Suspense>;
}
