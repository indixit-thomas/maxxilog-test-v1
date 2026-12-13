import { Suspense } from "react";
import Link from "next/link";
import { Cover } from "@/components/Cover";
import { connection } from "next/server";
import { FaCubes, FaMapMarkerAlt, FaEuroSign, FaTruck, FaStar, FaChartLine, FaEye, FaDownload, FaChevronDown } from "react-icons/fa";
import { Band, PageTitle, fmtDate, fmtNum } from "@/components/ui";
import { Gauge } from "@/components/Gauge";
import { getClosedFigures, getDashboard, getPackDashboard, type DashPack } from "@/lib/dashboard";

const DAY = 86400000;
const toTime = (d: string) => new Date(`${d}T00:00:00Z`).getTime();

/** « n jours restants » (date butoir incluse, 0 une fois passée) et barre d'avancement depuis l'ouverture de la campagne. */
function Remaining({ start, end, today }: { start: string; end: string | null; today: string }) {
  const now = toTime(today);
  const days = end ? Math.max(0, Math.round((toTime(end) - now) / DAY) + 1) : 0;
  const span = end ? (toTime(end) - toTime(start)) / DAY : 0;
  const pct = span > 0 ? Math.max(0, Math.round((Math.min(span, (now - toTime(start)) / DAY) / span) * 100)) : 0;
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
const ex = (n: number | null) => (n === null ? "NA" : `${fmtNum(n)} exemplaires`);

async function PackBlock({ pack, today }: { pack: DashPack; today: string }) {
  const d = await getPackDashboard(pack);
  const steps = [
    { k: "1", icon: <FaCubes />, t: "COMMANDE", phase: "Collecte des Commandes", end: pack.order_deadline, part: "ayant passé commande", v: d.steps.s1 },
    { k: "2", icon: <FaMapMarkerAlt />, t: "LIVRAISON", phase: "Livraison des Commandes", end: pack.delivery_deadline, part: "ayant programmé une livraison", v: d.steps.s2 },
    { k: "3", icon: <FaEuroSign />, t: "FACTURATION", phase: "Facturation des Commandes", end: pack.billing_deadline, part: "ayant renseigné leur facturation", v: d.steps.s3 },
    ...(d.has4 ? [{ k: "4", icon: <FaTruck />, t: "DEVIS TRANSPORT", phase: "Devis transport", end: pack.cadenced_deliveries_deadline, part: "ayant renseigné leurs devis transport", v: d.steps.s4 }] : []),
    ...(d.has5 ? [{ k: "5", icon: <FaStar />, t: "OPTIONS", phase: "Options Carte Magique", end: pack.options_deadline ?? pack.order_deadline, part: "ayant renseigné leurs options", v: d.steps.s5 }] : []),
  ];
  const master = d.ops[0];
  return (
    <div className="mb-10">
      <h3 className="mb-4 text-[22px] text-brand">{pack.name}</h3>
      <div className="flex flex-wrap gap-6 border-y border-gray-100 py-3">
        {d.ops.map((o) => <div key={o.id} className="flex flex-col items-start gap-2"><Cover image={o.image} name={o.name} /><h4 className="text-[16px] font-medium">{o.name}</h4></div>)}
        {!d.ops.length && <p className="text-gray-600">Aucune opération dans cette campagne pour l&apos;instant. <Link href={`/catalogue/campagnes/${pack.id}/operations`} className="text-brand underline">Ajouter une opération</Link></p>}
      </div>
      {d.alerts.map((a) => <p key={a} className="mt-4 bg-red/10 px-4 py-3 text-[14px] font-semibold text-red">{a}</p>)}
      {master && (
        <div className="mt-8 flex flex-wrap gap-6">
          {steps.map((st) => (
            <div key={st.k} className="w-[240px] rounded border border-brand px-6 py-6 text-center text-brand">
              <div className="text-[38px]"><span className="inline-block">{st.icon}</span></div>
              <p className="mt-4 text-[17px] font-medium">{st.t}</p>
              <p className="mt-4 text-[15px]">Étape {st.k}</p>
              <p className="mt-12 text-[14px] leading-5">La phase de <b>{st.phase}</b><br />sera <b>clôturée</b> dans :</p>
              <Remaining start={pack.validity_start_date} end={st.end} today={today} />
              <hr className="my-5 border-gray-200" />
              <p className="mt-12 text-[14px] leading-[22px]">La part des adhérents {st.part} est de :</p>
              <div className="mt-5"><Gauge pct={pct(st.v, d.total)} /></div>
              <p className="mt-5 text-[11px] font-semibold text-[#222]">Soit {st.v} / {d.total} adhérents</p>
              <Link href={`/operations/${master.slug}/etape-${st.k}`} className="btn-solid mt-10 px-6 py-3"><FaEye /> Voir les détails</Link><br />
              <a href={`/api/export/${master.slug}?etape=${st.k}`} className="btn-outline mt-5 px-6 py-2.5"><FaDownload /> Exporter</a>
            </div>
          ))}
          <div className="w-[240px] rounded border border-brand px-6 py-6 text-center text-brand">
            <div className="text-[38px]"><FaChartLine className="mx-auto" /></div>
            <p className="mt-4 text-[17px] font-medium">RECAPITULATIFS</p>
            <Link href={`/operations/${master.slug}/etape-6`} className="btn-solid mt-16 px-6 py-3"><FaEye /> Voir les détails</Link>
          </div>
        </div>
      )}
      {d.figures.length > 0 && (
        <details className="group mt-10">
          <summary className="flex cursor-pointer list-none items-center justify-center gap-2 text-[15px] font-medium text-brand">
            Chiffre de la campagne <FaChevronDown className="transition group-open:rotate-180" />
          </summary>
          {d.figures.map((f) => (
            <div key={f.op.id} className="mt-8 flex flex-wrap items-start gap-6 border-t border-gray-100 pt-8">
              <div className="w-[415px]">
                <h3 className="text-[20px]">{f.op.name}</h3>
                <div className="mt-6 space-y-7 text-brand">
                  <div className="bg-[#fde8ea] px-6 py-4"><p className="text-[17px] font-medium">Quantité N-1</p><p className="mt-2 text-[13px] font-bold">{ex(f.n1)}</p></div>
                  <div className="bg-[#ef5350] px-6 py-4"><p className="text-[17px] font-medium">Quantité actuelle</p><p className="mt-2 text-[13px] font-bold">{ex(f.qte)}</p></div>
                  <div className="bg-[#66bb6a] px-6 py-4"><p className="text-[17px] font-medium">Projection finale</p><p className="mt-2 text-[13px] font-bold">{ex(f.projection)}</p></div>
                </div>
              </div>
              <div className="grid flex-1 grid-cols-1 gap-5 pt-[52px] xl:grid-cols-2">
                {f.versions.map((v) => (
                  <div key={v.version} className="bg-[#f2f2f2] px-4 py-4 text-[13px]">
                    <div className="flex items-start justify-between"><span>Version {v.version}:</span><span className="text-[18px]">{v.pct.toLocaleString("fr-FR")} %</span></div>
                    <p className="font-bold text-brand">{fmtNum(v.qte)} exemplaires</p>
                    <p className="mt-2 text-right text-[10px] italic">Soit {v.done} / {v.total} adhérents</p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </details>
      )}
    </div>
  );
}

async function ClosedOp({ op }: { op: Awaited<ReturnType<typeof getDashboard>>["closed"][number] }) {
  const f = await getClosedFigures(op);
  return (
    <div className="flex gap-6 border border-gray-100 p-6">
      <Cover image={op.image} name={op.name} className="hidden h-[190px] md:block" />
      <div className="flex-1">
      <h3 className="text-[20px]">{op.name}</h3>
      <p className={`mt-2 text-[14px] ${op.is_canceled ? "font-semibold text-red" : "text-gray-600"}`}>
        {op.is_canceled ? "Cette opération est annulée !" : "Cette opération est terminée !"}
      </p>
      <a href={`/api/export/${op.slug}?etape=1`} className="btn-outline mt-4 px-5 py-2 text-[14px]"><FaDownload /> Exporter étape 1</a>
      <div className="mt-5 grid grid-cols-2 gap-4 text-[13px] lg:grid-cols-4">
        {[["Date de clôture de l'opération", fmtDate(op.end)], ["Quantité finale", ex(f.qte)], ["Quantité N-1", ex(f.n1)],
          ["Variation Commande d’exemplaires N-1", ex(f.qte - f.n1)]].map(([t, v]) => (
          <div key={t} className="bg-[#f2f2f2] px-4 py-4"><p>{t}</p><p className="mt-2 font-bold text-brand">{v}</p></div>
        ))}
      </div>
      </div>
    </div>
  );
}

async function Dashboard() {
  await connection();
  const { current, closed, today } = await getDashboard();
  return (
    <>
      {current.length > 0 && (
        <section className="mb-6 bg-white">
          <Band>Campagne en cours</Band>
          <div className="px-10 pt-10 pb-6">{current.map((p) => <PackBlock key={p.id} pack={p} today={today} />)}</div>
        </section>
      )}
      <section className="bg-white">
        <Band>Opérations terminées</Band>
        <div className="space-y-6 px-10 py-10">
          {closed.map((op) => <ClosedOp key={op.id} op={op} />)}
          {!closed.length && <p className="text-gray-600">Aucune opération terminée.</p>}
        </div>
      </section>
    </>
  );
}

export default function Page() {
  return (
    <>
      <PageTitle>Tableau de bord des opérations catalogues</PageTitle>
      <Suspense fallback={<p className="bg-white p-8">Chargement…</p>}><Dashboard /></Suspense>
    </>
  );
}
