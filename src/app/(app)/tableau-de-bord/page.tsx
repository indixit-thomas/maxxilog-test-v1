import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { FaCubes, FaMapMarkerAlt, FaEuroSign, FaChartLine, FaEye, FaDownload } from "react-icons/fa";
import { Band, PageTitle, fmtDate, fmtNum } from "@/components/ui";
import { Gauge } from "@/components/Gauge";
import { getPackDashboard, listDashPacks, type DashPack } from "@/lib/dashboard";

const DAY = 86400000;
const toTime = (d: string) => new Date(`${d}T00:00:00`).getTime();

/** Barre « jours restants » entre l'ouverture de la campagne et la date butoir de l'étape. */
function Remaining({ start, end, today }: { start: string; end: string | null; today: string }) {
  if (!end) return <p className="mt-6 text-[11px] font-semibold">Pas de date butoir</p>;
  const now = toTime(today), s = toTime(start), e = toTime(end) + DAY;
  const days = Math.max(0, Math.round((e - now) / DAY));
  const pct = Math.min(100, Math.max(0, ((now - s) / Math.max(1, e - s)) * 100));
  return (
    <div className="mx-auto mt-6 w-[170px]">
      <div className="relative h-[6px] rounded bg-gray-100">
        <div className="h-full rounded bg-[#5cb87a]" style={{ width: `${pct}%` }} />
        <div className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#5cb87a] bg-white" style={{ left: `${pct}%` }} />
      </div>
      <p className="mt-5 text-[11px] font-semibold">{days ? `${days} jours restants` : `Clôturée le ${fmtDate(end)}`}</p>
    </div>
  );
}

const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);

function stateOf(pack: DashPack, today: string) {
  if (pack.validity_end_date && pack.validity_end_date < today) return "Campagne terminée";
  if (pack.validity_start_date && pack.validity_start_date > today) return "Campagne à venir";
  return "Campagne en cours";
}

async function PackBlock({ pack, today }: { pack: DashPack; today: string }) {
  const ops = await getPackDashboard(pack);
  return (
    <section className="mb-6 bg-white">
      <Band>{stateOf(pack, today)}</Band>
      <div className="px-10 pt-10 pb-12">
        <span className="badge-red">{pack.name}</span>
        <span className="ml-4 text-[14px] text-gray-500">du {fmtDate(pack.validity_start_date)} au {fmtDate(pack.validity_end_date)}</span>
        {!ops.length && <p className="mt-6 text-gray-600">Aucune opération dans cette campagne pour l&apos;instant. <Link href={`/catalogue/campagnes/${pack.id}/operations`} className="text-brand underline">Ajouter une opération</Link></p>}
        {ops.map((d) => {
          const steps = [
            { k: "1", icon: <FaCubes />, t: "COMMANDE", phase: "Collecte des Commandes", end: pack.order_deadline, part: "ayant passé commande", v: d.s1 },
            { k: "2", icon: <FaMapMarkerAlt />, t: "LIVRAISON", phase: "Livraison des Commandes", end: pack.delivery_deadline, part: "ayant programmé une livraison", v: d.s2 },
            { k: "3", icon: <FaEuroSign />, t: "FACTURATION", phase: "Facturation des Commandes", end: pack.billing_deadline, part: "ayant renseigné leur facturation", v: d.s3 },
          ];
          return (
            <div key={d.op.id}>
              <div className="mx-4 mt-6 border-y border-gray-100 py-2">
                <p className="mt-4 mb-2 ml-4 text-[24px]">{d.op.name}</p>
                <p className="mb-2 ml-4 text-[13px] text-gray-500">{d.op.slug}</p>
              </div>
              <div className="mt-10 flex flex-wrap gap-6">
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
                    <Link href={`/operations/${d.op.slug}/etape-${st.k}`} className="btn-solid mt-10 px-6 py-3"><FaEye /> Voir les détails</Link><br />
                    <a href={`/api/export/${d.op.slug}?etape=${st.k}`} className="btn-outline mt-5 px-6 py-2.5"><FaDownload /> Exporter</a>
                  </div>
                ))}
                <div className="w-[240px] rounded border border-brand px-6 py-6 text-center text-brand">
                  <div className="text-[38px]"><FaChartLine className="mx-auto" /></div>
                  <p className="mt-4 text-[17px] font-medium">RECAPITULATIFS</p>
                  <Link href={`/operations/${d.op.slug}/etape-6`} className="btn-solid mt-16 px-6 py-3"><FaEye /> Voir les détails</Link><br />
                  <a href={`/api/export/${d.op.slug}?etape=6`} className="btn-outline mt-5 px-6 py-2.5"><FaDownload /> Exporter</a>
                </div>
              </div>
              <p className="mt-16 text-center text-[15px] font-medium text-brand">Chiffre de la campagne</p>
              <div className="mt-8 flex flex-wrap items-start gap-6 border-t border-gray-100 pt-8">
                <div className="w-[415px]">
                  <span className="badge-red">{d.op.name}</span>
                  <div className="mt-10 space-y-7 text-brand">
                    <div className="bg-[#fde8ea] px-6 py-4"><p className="text-[17px] font-medium">Quantité N-1</p><p className="mt-2 text-[13px] font-bold">{d.n1 ? `${fmtNum(d.n1)} exemplaires` : "Non renseignée"}</p></div>
                    <div className="bg-[#ef5350] px-6 py-4"><p className="text-[17px] font-medium">Quantité actuelle</p><p className="mt-2 text-[13px] font-bold">{fmtNum(d.qte)} exemplaires</p></div>
                    <div className="bg-[#66bb6a] px-6 py-4"><p className="text-[17px] font-medium">Projection finale</p><p className="mt-2 text-[13px] font-bold">{fmtNum(d.projection)} exemplaires</p></div>
                  </div>
                </div>
                <div className="grid flex-1 grid-cols-1 gap-5 pt-[78px] xl:grid-cols-2">
                  {d.versions.map((v) => (
                    <div key={v.version} className="bg-[#f2f2f2] px-4 py-4 text-[13px]">
                      <div className="flex items-start justify-between"><span>Version {v.version} :</span><span className="text-[18px]">{v.total ? ((v.done / v.total) * 100).toFixed(2).replace(/\.00$/, "") : 0} %</span></div>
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
  );
}

async function Dashboard({ searchParams }: { searchParams: Promise<{ campagne?: string }> }) {
  await connection();
  const [{ campagne }, { packs, current, today }] = await Promise.all([searchParams, listDashPacks()]);
  const chosen = campagne ? packs.filter((p) => String(p.id) === campagne) : current.length ? current : packs.slice(0, 1);
  return (
    <>
      <form className="mb-5 flex flex-wrap items-center gap-3 bg-white px-10 py-5 text-[14px]">
        <label htmlFor="campagne">Campagne affichée :</label>
        <select id="campagne" name="campagne" defaultValue={campagne ?? ""} className="input w-[420px] py-2">
          <option value="">{current.length ? "Campagnes en cours et à venir" : "Dernière campagne"}</option>
          {packs.map((p) => <option key={p.id} value={p.id}>{p.name} ({fmtDate(p.validity_start_date)} – {fmtDate(p.validity_end_date)})</option>)}
        </select>
        <button className="btn-outline px-4 py-2 text-[14px]">Afficher</button>
        {!current.length && !campagne && <span className="text-gray-500">Aucune campagne en cours : affichage de la plus récente.</span>}
      </form>
      {!chosen.length && <p className="bg-white p-8">Aucune campagne.</p>}
      {chosen.map((p) => <PackBlock key={p.id} pack={p} today={today} />)}
    </>
  );
}

export default function Page({ searchParams }: PageProps<"/tableau-de-bord">) {
  return (
    <>
      <PageTitle>Tableau de bord des opérations catalogues</PageTitle>
      <Suspense fallback={<p className="bg-white p-8">Chargement…</p>}><Dashboard searchParams={searchParams} /></Suspense>
    </>
  );
}
