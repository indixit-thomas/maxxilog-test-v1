import { Suspense } from "react";
import Link from "next/link";
import { FaCubes, FaMapMarkerAlt, FaEuroSign, FaTruck, FaChartLine, FaEye, FaDownload } from "react-icons/fa";
import { Band, PageTitle, fmtNum } from "@/components/ui";
import { Gauge } from "@/components/Gauge";
import { getDashboard } from "@/lib/data";

const DAY = 86400000;
function Remaining({ start, end }: { start: string; end: string | null }) {
  const now = Date.now();
  const e = end ? new Date(end).getTime() : now;
  const s = new Date(start).getTime();
  const days = Math.max(0, Math.ceil((e - now) / DAY));
  const pct = Math.min(100, Math.max(0, ((now - s) / Math.max(1, e - s)) * 100));
  return (
    <div className="mx-auto mt-6 w-[170px]">
      <div className="relative h-[6px] rounded bg-gray-100">
        <div className="h-full rounded bg-[#5cb87a]" style={{ width: `${pct}%` }} />
        <div className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#5cb87a] bg-white" style={{ left: `${pct}%` }} />
      </div>
      <p className="mt-5 text-[11px] font-semibold">{days} jours restants</p>
    </div>
  );
}

const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);

async function Dashboard() {
  const data = await getDashboard();
  if (!data.length) return <p className="bg-white p-8">Aucune campagne en cours.</p>;
  return data.map(({ c, opsStats }, idx) => (
    <section key={c.id} className="mb-6 bg-white">
      {idx === 0 && <Band>Campagne en cours</Band>}
      <div className="px-10 pt-10 pb-12">
        <span className="badge-red">{c.nom}</span>
        {opsStats.map(({ op, s, versions }) => {
          const steps = [
            { k: "commande", icon: <FaCubes />, t: "COMMANDE", n: 1, phase: "Collecte des Commandes", end: c.clotureCommande, part: "ayant passé commande", v: s.cmd },
            { k: "livraison", icon: <FaMapMarkerAlt />, t: "LIVRAISON", n: 2, phase: "Livraison des Commandes", end: c.clotureLivraison, part: "ayant programmé une livraison", v: s.liv },
            { k: "facturation", icon: <FaEuroSign />, t: "FACTURATION", n: 3, phase: "Facturation des Commandes", end: c.clotureFacturation, part: "ayant renseigné leur facturation", v: s.fac },
            { k: "devis", icon: <FaTruck />, t: "DEVIS TRANSPORT", n: 4, phase: "Devis transport", end: c.clotureDevis, part: "ayant renseigné leurs devis transport", v: s.dev },
          ];
          const projection = s.cmd ? Math.round((s.qte * s.total) / s.cmd) : 0;
          return (
            <div key={op.id}>
              <div className="mx-4 mt-6 border-y border-gray-100 py-2">
                {op.couverture && <img src={op.couverture} alt="" className="ml-4 h-[200px] w-[200px] object-cover" />}
                <p className="mt-4 mb-2 ml-4 text-[24px]">{op.nom}</p>
              </div>
              <div className="mt-10 flex flex-wrap gap-6">
                {steps.map((st) => (
                  <div key={st.k} className="w-[240px] rounded border border-brand px-6 py-6 text-center text-brand">
                    <div className="text-[38px]"><span className="inline-block">{st.icon}</span></div>
                    <p className="mt-4 text-[17px] font-medium">{st.t}</p>
                    <p className="mt-4 text-[15px]">Étape {st.n}</p>
                    <p className="mt-12 text-[14px] leading-5">La phase de <b>{st.phase}</b><br />sera <b>clôturée</b> dans :</p>
                    <Remaining start={c.dateDebut} end={st.end} />
                    <hr className="my-5 border-gray-200" />
                    <p className="mt-12 text-[14px] leading-[22px]">La part des adhérents {st.part} est de :</p>
                    <div className="mt-5"><Gauge pct={pct(st.v, s.total)} /></div>
                    <p className="mt-5 text-[11px] font-semibold text-[#222]">Soit {st.v} / {s.total} adhérents</p>
                    <Link href={`/operations/${op.slug}/etape-${st.n}`} className="btn-solid mt-10 px-6 py-3"><FaEye /> Voir les détails</Link><br />
                    <a href={`/api/export/${op.slug}?etape=${st.n}`} className="btn-outline mt-5 px-6 py-2.5"><FaDownload /> Exporter</a>
                  </div>
                ))}
                <div className="w-[240px] rounded border border-brand px-6 py-6 text-center text-brand">
                  <div className="text-[38px]"><FaChartLine className="mx-auto" /></div>
                  <p className="mt-4 text-[17px] font-medium">RECAPITULATIFS</p>
                  <Link href={`/operations/${op.slug}/etape-6`} className="btn-solid mt-16 px-6 py-3"><FaEye /> Voir les détails</Link>
                </div>
              </div>
              <p className="mt-16 text-center text-[15px] font-medium text-brand">Chiffre de la campagne</p>
              <div className="mt-8 flex flex-wrap items-start gap-6 border-t border-gray-100 pt-8">
                {op.couverture && <img src={op.couverture} alt="" className="h-[265px] w-[200px] object-cover" />}
                <div className="w-[415px]">
                  <span className="badge-red">{op.nom}</span>
                  <div className="mt-10 space-y-7 text-brand">
                    <div className="bg-[#fde8ea] px-6 py-4"><p className="text-[17px] font-medium">Quantité N-1</p><p className="mt-2 text-[13px] font-bold">{fmtNum(op.quantiteN1)} exemplaires</p></div>
                    <div className="bg-[#ef5350] px-6 py-4"><p className="text-[17px] font-medium">Quantité actuelle</p><p className="mt-2 text-[13px] font-bold">{fmtNum(s.qte)} exemplaires</p></div>
                    <div className="bg-[#66bb6a] px-6 py-4"><p className="text-[17px] font-medium">Projection finale</p><p className="mt-2 text-[13px] font-bold">{fmtNum(projection)} exemplaires</p></div>
                  </div>
                </div>
                <div className="grid flex-1 grid-cols-1 gap-5 pt-[78px] xl:grid-cols-2">
                  {versions.map((v) => (
                    <div key={v.version} className="bg-[#f2f2f2] px-4 py-4 text-[13px]">
                      <div className="flex items-start justify-between"><span>Version {v.version}:</span><span className="text-[18px]">{v.total ? ((v.done / v.total) * 100).toFixed(2).replace(/\.00$/, "") : 0} %</span></div>
                      <p className="font-bold text-brand">{fmtNum(v.qte)} exemplaires</p>
                      <p className="mt-2 text-right text-[10px] italic">Soit {v.done} / {v.total} adhérents</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  ));
}

export default function Page() {
  return (
    <>
      <PageTitle>Tableau de bord des opérations catalogues</PageTitle>
      <Suspense fallback={<p className="bg-white p-8">Chargement…</p>}><Dashboard /></Suspense>
    </>
  );
}
