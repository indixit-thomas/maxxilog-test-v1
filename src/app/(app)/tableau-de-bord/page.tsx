/* eslint-disable @next/next/no-img-element -- visuels servis par la route protégée /visuels, hors optimiseur d'images */
import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { fmtDate, fmtNum } from "@/components/ui";
import { getClosedFigures, getDashboard, getPackDashboard, type DashPack } from "@/lib/dashboard";

// Balisage d'origine : dashboard/admin.html.twig (#page-operations, .etape-admin, .progress-circle, .table-dashboard…).

const DAY = 86400000;
const toTime = (d: string) => new Date(`${d}T00:00:00Z`).getTime();
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
const ex = (n: number | null) => (n === null ? "NA" : `${fmtNum(n)} exemplaires`);
const visuel = (image: string) => `/visuels/${encodeURIComponent(image)}`;

/** Barre « jours restants » : avancement depuis l'ouverture de la campagne jusqu'à la date butoir (incluse). */
function Remaining({ start, end, today }: { start: string; end: string | null; today: string }) {
  const now = toTime(today);
  const days = end ? Math.max(0, Math.round((toTime(end) - now) / DAY) + 1) : 0;
  const span = end ? (toTime(end) - toTime(start)) / DAY : 0;
  const p = span > 0 ? Math.max(0, Math.round((Math.min(span, (now - toTime(start)) / DAY) / span) * 100)) : 100;
  return (
    <>
      <div className="progress"><div className="progress-bar" role="progressbar" aria-valuenow={p} aria-valuemin={0} aria-valuemax={100} style={{ width: `${p}%` }} /></div>
      <p className="unite">{days} jours restants</p>
    </>
  );
}

function Circle({ value }: { value: number }) {
  return (
    <div className="progress-circle" data-percentage={value}>
      <span className="progress-left"><span className="progress-bar" /></span>
      <span className="progress-right"><span className="progress-bar" /></span>
      <div className="progress-value">{value}%</div>
    </div>
  );
}

function Block({ cls, title, value }: { cls: string; title: string; value: string }) {
  return <tr><td><div className={`bg-dashboard-default block-dashboard ${cls}`}><h4>{title}</h4><p className="bleu"><b>{value}</b></p></div></td></tr>;
}

type Version = { version: string; pct: number; qte: number; done: number; total: number };
function Versions({ list }: { list: Version[] }) {
  return (
    <table className="table-dashboard"><tbody>
      {list.map((v) => (
        <tr key={v.version}><td>
          <div className="bg-gris version">
            <table className="table-box-dashbord"><tbody>
              <tr><td>Version {v.version}:</td><td className="table-box-dashbord-percent"><span>{v.pct.toLocaleString("en-US")} %</span></td></tr>
              <tr><td colSpan={2}><span className="bleu"><b>{fmtNum(v.qte)} exemplaires</b></span></td></tr>
              <tr><td colSpan={2} className="table-box-dashbord-footer"><span><i>Soit {v.done} / {v.total} adhérents</i></span></td></tr>
            </tbody></table>
          </div>
        </td></tr>
      ))}
    </tbody></table>
  );
}

async function PackBlock({ pack, today }: { pack: DashPack; today: string }) {
  const d = await getPackDashboard(pack);
  const steps = [
    { k: "1", icon: "fa-cubes", t: "Commande", phase: "Collecte des Commandes", end: pack.order_deadline, part: "ayant passé commande", v: d.steps.s1 },
    { k: "2", icon: "fa-map-marker", t: "Livraison", phase: "Livraison des Commandes", end: pack.delivery_deadline, part: "ayant programmé une livraison", v: d.steps.s2 },
    { k: "3", icon: "fa-eur", t: "Facturation", phase: "Facturation des Commandes", end: pack.billing_deadline, part: "ayant renseigné leur facturation", v: d.steps.s3 },
    ...(d.has4 ? [{ k: "4", icon: "fa-truck", t: "Devis transport", phase: "Devis transport", end: pack.cadenced_deliveries_deadline, part: "ayant renseigné leurs devis transport", v: d.steps.s4 }] : []),
    ...(d.has5 ? [{ k: "5", icon: "fa-star", t: "Options", phase: "Options Carte Magique", end: pack.options_deadline ?? pack.order_deadline, part: "ayant renseigné leurs options", v: d.steps.s5 }] : []),
  ];
  const master = d.ops[0];
  return (
    <div className="box p-a-lg">
      <div className="row">
        <div className="etapes col-md-10 text-center text-md-left"><h3>{pack.name}</h3></div>
        <div className="col-md-12">
          <div className="table-responsive p-x-md">
            <table className="table"><thead><tr>
              {d.ops.map((o) => (
                <th key={o.id} scope="col">
                  {o.image && <img className="img-responsive img-op" src={visuel(o.image)} alt={`Opération ${o.name}`} />}
                  <h4 className="mt-3">{o.name}</h4>
                </th>
              ))}
              {!d.ops.length && <th scope="col">Aucune opération dans cette campagne pour l&apos;instant. <Link href={`/catalogue/campagnes/${pack.id}/operations`}>Ajouter une opération</Link></th>}
              <th scope="col" />
            </tr></thead></table>
          </div>
        </div>
        {d.alerts.map((a) => <div key={a} className="col-md-12"><div className="alert alert-danger"><b>{a}</b></div></div>)}
        {master && (
          <div className="etapes col-md-12">
            <div className="row">
              {steps.map((st) => (
                <div key={st.k} className={`col-12 col-lg-2 text-center etape${st.k} p-y-md`}>
                  <div className="etape-admin border-bleu">
                    <i className={`fa ${st.icon} illu`} aria-hidden="true" />
                    <p className="titre">{st.t}</p>
                    <span>Étape {st.k}</span>
                    <p className="description">La phase de <b>{st.phase}</b><br />sera <b>clôturée</b> dans :</p>
                    <Remaining start={pack.validity_start_date} end={st.end} today={today} />
                    <hr />
                    <p className="description">La part des adhérents {st.part} est de :</p>
                    <Circle value={pct(st.v, d.total)} />
                    <p className="unite">Soit {st.v} / {d.total} adhérents</p>
                    <p className="m-t-md">
                      <Link className="btn btn-bleu" href={`/operations/${encodeURIComponent(master.slug)}/etape-${st.k}`}><i className="fa fa-eye" />Voir les détails</Link>
                      <a className="btn btn-bleu-bordure" href={`/api/export/${encodeURIComponent(master.slug)}?etape=${st.k}`}><i className="fa fa-download" />Exporter</a>
                    </p>
                  </div>
                </div>
              ))}
              <div className="col-12 col-lg-2 text-center etape3 p-y-md">
                <div className="etape-admin border-bleu">
                  <i className="fa fa-fw fa-line-chart illu" aria-hidden="true" />
                  <p className="titre">Recapitulatifs</p>
                  <span />
                  <p className="description" />
                  <p className="unite" />
                  <p className="m-t-md"><Link className="btn btn-bleu" href={`/operations/${encodeURIComponent(master.slug)}/etape-6`}><i className="fa fa-eye" />Voir les détails</Link></p>
                </div>
              </div>
            </div>
          </div>
        )}
        {d.figures.length > 0 && (
          <details className="col-md-12">
            <summary className="details text-center bleu" style={{ listStyle: "none", cursor: "pointer" }}>
              <a>Chiffre de la campagne<br /><i className="fa fa-chevron-down rotate" aria-hidden="true" /></a>
            </summary>
            {d.figures.map((f) => (
              <div key={f.op.id} className="row">
                <div className="col-md-2">
                  <div className="visuel-catalogue text-center text-md-left">
                    {f.op.image && <img className="img-responsive" src={visuel(f.op.image)} alt={f.op.name} />}
                  </div>
                </div>
                <div className="etapes col-md-10 text-center text-md-left">
                  <h3>{f.op.name}</h3>
                  <div className="row m-b-md">
                    <div className="col-md-4">
                      <table className="table-dashboard"><tbody>
                        <Block cls="red-50" title="Quantité N-1" value={ex(f.n1)} />
                        <Block cls="red-400" title="Quantité actuelle" value={ex(f.qte)} />
                        <Block cls="green-400" title="Projection finale" value={ex(f.projection)} />
                      </tbody></table>
                    </div>
                    <div className="col-md-4"><Versions list={f.versions.slice(0, 3)} /></div>
                    <div className="col-md-4"><Versions list={f.versions.slice(3)} /></div>
                  </div>
                </div>
              </div>
            ))}
          </details>
        )}
      </div>
    </div>
  );
}

async function ClosedOp({ op }: { op: Awaited<ReturnType<typeof getDashboard>>["closed"][number] }) {
  const f = await getClosedFigures(op);
  return (
    <div className="box p-a-lg">
      <div className="row">
        <div className="col-md-2">
          <div className="visuel-catalogue text-center text-md-left">{op.image && <img className="img-responsive" src={visuel(op.image)} alt={op.name} />}</div>
        </div>
        <div className="etapes col-md-8">
          <h3 className="text-center text-md-left">{op.name}</h3>
          <span className="etat text-center text-md-left">{op.is_canceled ? "Cette opération est annulée !" : "Cette opération est terminée !"}</span>
        </div>
        <div className="col-md-2">
          <a className="btn btn-bleu-bordure align-top" href={`/api/export/${encodeURIComponent(op.slug)}?etape=1`}><i className="fa fa-download" />Exporter étape 1</a>
        </div>
      </div>
      <div className="row m-b-md">
        {[["Date de clôture de l'opération", fmtDate(op.end)], ["Quantité finale", ex(f.qte)], ["Quantité N-1", ex(f.n1)],
          ["Variation Commande d’exemplaires N-1", ex(f.qte - f.n1)]].map(([t, v]) => (
          <div key={t} className="col-md-3"><div className="bg-gris bloc-ope-terminee"><h4>{t}</h4><p className="bleu"><b>{v}</b></p></div></div>
        ))}
      </div>
    </div>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return <section id={id}><div className="row"><div className="col-12"><h2>{title}</h2>{children}</div></div></section>;
}

async function Dashboard() {
  await connection();
  const { current, closed, today } = await getDashboard();
  return (
    <>
      {current.length > 0 && <Section id="ope-cours" title="Campagne en cours">{current.map((p) => <PackBlock key={p.id} pack={p} today={today} />)}</Section>}
      <Section id="ope-termine" title="Opérations terminées">
        {closed.map((op) => <ClosedOp key={op.id} op={op} />)}
        {!closed.length && <div className="box p-a-lg">Aucune opération terminée.</div>}
      </Section>
    </>
  );
}

export default function Page() {
  return (
    <div id="page-operations" className="padding">
      <div className="row"><div className="col-12"><h1>Tableau de bord des opérations catalogues</h1></div></div>
      <Suspense fallback={<div className="box p-a-lg">Chargement…</div>}><Dashboard /></Suspense>
    </div>
  );
}
