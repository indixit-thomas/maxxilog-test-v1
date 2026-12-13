import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FaDownload } from "react-icons/fa";
import { PageTitle, Soon } from "@/components/ui";
import { Gauge } from "@/components/Gauge";
import { Cover } from "@/components/Cover";
import { getFollowup, status1, stepLabel } from "@/lib/admin-followup";
import { Step1, Step2, Step3, Step4, Step5, Step6, type Row } from "./Followup";

const ETAPES: Record<string, string> = {
  "etape-1": "Étape 1 : Gestion des Commandes et Relances",
  "etape-2": "Étape 2 : Gestion des Livraisons",
  "etape-3": "Étape 3 : Gestion des Préférences de Facturation",
  "etape-4": "Étape 4 : Gestion des livraisons cadencées",
  "etape-5": "Étape 5 : Gestion des options Carte Magique",
  "etape-6": "Étape 6 : Récapitulatif des commandes",
};
const TYPES: Record<number, string> = { 1: "Magasin", 2: "Zone primaire", 3: "Zone complémentaire" };
const eur = (v: number) => v.toLocaleString("fr-FR", { style: "currency", currency: "EUR" });

async function Content({ params }: { params: Promise<{ slug: string; etape: string }> }) {
  const { slug, etape } = await params;
  if (!ETAPES[etape]) notFound();
  const data = await getFollowup(slug);
  if (!data) notFound();
  const { op, pack, members } = data;
  if (!pack) return (<><PageTitle>{ETAPES[etape]}</PageTitle><Soon what={`${ETAPES[etape]} — ${op.name}`} /></>);

  const rows: Row[] = members.map((m) => ({
    user_id: m.user_id, adherent: `${m.civility ?? ""} ${m.name} ${m.surnames}`.trim(), stores: m.stores, email: m.email, phone: m.phone, mobile: m.mobile,
    pack_slug: m.pack_slug, qs: m.qs, qp: m.qp, qo: m.qo, amount: m.amount, status: status1(m),
    s1: stepLabel(m, m.steps.s1), s2: stepLabel(m, m.steps.s2), s3: stepLabel(m, m.steps.s3),
    done: !!m.order && !m.order.no_order_all && m.steps.s1,
    deliveries: m.deliveries.filter((d) => d.quantity > 0).map((d) => `${d.op} · ${TYPES[d.type] ?? "Livraison"} : ${d.point || `point n° ${d.delivery_point_id}`} — ${d.quantity.toLocaleString("fr-FR")} ex`),
    billings: m.billings.map((b) => `${b.company} : ${eur(b.amount)}`), updated_at: m.updated_at,
    s4: m.order?.cad_refuse ? "Refusée" : stepLabel(m, m.steps.s4), cad_total: m.order?.cad_total ?? 0,
    s5: stepLabel(m, m.steps.s5), contact: m.order?.contact_required ?? null, contact_at: m.order?.contact_at ?? null,
    cadences: m.cadences.filter((c) => c.rows.length).map((c) => `${c.store} : ${c.rows.map((r) => `S${r.week} × ${r.quantity} pal.`).join(", ")}`),
  }));
  const step = etape === "etape-6" ? 1 : Number(etape.slice(-1));
  const key = (["s1", "s2", "s3", "s4", "s5"] as const)[step - 1];
  const done = members.filter((m) => m.order && (m.order.no_order_all || (m.steps[key] && !m.order.is_draft))).length;
  const pct = members.length ? Math.round((done / members.length) * 100) : 0;
  const exportBtn = <a href={`/api/export/${op.slug}?etape=${etape.slice(-1)}`} className="btn-outline text-[14px]"><FaDownload /> Exporter ({ETAPES[etape].split(":")[0].trim()})</a>;

  return (
    <>
      <PageTitle>{ETAPES[etape]}</PageTitle>
      <div className="bg-white px-10 pt-12 pb-12">
        <div className="mx-10 flex items-center gap-6 border-y border-gray-100 py-2">
          <Cover image={op.image} name={op.name} className="my-2 h-[110px]" />
          <div><p className="mt-4 mb-2 text-[24px]">{op.name}</p><p className="mb-2 text-[14px] text-gray-500">{op.slug}</p></div>
        </div>
        <div className="mt-4 flex flex-wrap justify-between gap-6">
          <div className="space-y-7">
            <p><span className="badge-red">Campagne {pack.name}</span></p>
            <nav className="flex flex-wrap gap-2 text-[14px]">
              {Object.keys(ETAPES).map((e) => (
                <Link key={e} href={`/operations/${op.slug}/${e}`}
                  className={`rounded border px-3 py-1 ${e === etape ? "border-brand bg-brand text-white" : "border-brand text-brand"}`}>{ETAPES[e].split(":")[0]}</Link>
              ))}
            </nav>
            {exportBtn}
          </div>
          <div className="w-[520px] text-center">
            <p className="text-[15px] font-semibold text-brand">AVANCEMENT {etape === "etape-6" ? "ÉTAPE 1" : ETAPES[etape].split(":")[0].toUpperCase()}</p>
            <div className="mt-6"><Gauge pct={pct} size={150} /></div>
            <p className="mt-2 text-[14px]">Soit {done} / {members.length} adhérents</p>
          </div>
        </div>
        <section className="mt-12 border border-gray-100">
          <h2 className="px-4 pt-8 pb-6 text-[24px]">
            {etape === "etape-1" ? "Gestion des commandes par adhérents" : etape === "etape-2" ? "Livraisons par adhérents" : etape === "etape-3" ? "Facturation par adhérents" : etape === "etape-4" ? "Livraisons cadencées par adhérents" : etape === "etape-5" ? "Options Carte Magique par adhérents" : "Récapitulatif par adhérents"}
          </h2>
          {etape === "etape-1" && <Step1 rows={rows} packId={pack.id} />}
          {etape === "etape-2" && <Step2 rows={rows} />}
          {etape === "etape-3" && <Step3 rows={rows} />}
          {etape === "etape-4" && <Step4 rows={rows} />}
          {etape === "etape-5" && <Step5 rows={rows} />}
          {etape === "etape-6" && <Step6 rows={rows} />}
        </section>
        <div className="mt-10 text-center">{exportBtn}<br /><Link href="/tableau-de-bord" className="mt-8 inline-block text-[15px] text-brand underline">Retour au tableau de bord</Link></div>
      </div>
    </>
  );
}

export default function Page({ params }: PageProps<"/operations/[slug]/[etape]">) {
  return <Suspense fallback={<p className="bg-white p-8">Chargement…</p>}><Content params={params} /></Suspense>;
}
