import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Soon } from "@/components/ui";
import { getFollowup, status1, stepLabel } from "@/lib/admin-followup";
import { Step1, Step2, Step3, Step4, Step5, Step6, type Row } from "./Followup";

/** Écrans de suivi des étapes (order_pack_admin/edit/stepN de l'outil d'origine). */
const ETAPES: Record<string, { title: string; table: string; exports: [string, string][] }> = {
  "etape-1": { title: "Étape 1 : Gestion des Commandes et Relances", table: "Gestion des commandes par adhérents", exports: [["1", "Exporter les Commandes et Relances"]] },
  "etape-2": { title: "Étape 2 : Gestion des Livraisons", table: "Gestion des livraisons par adhérents", exports: [["2", "Exporter les Livraisons"]] },
  "etape-3": { title: "Étape 3 : Gestion des Préférences de Facturation", table: "Préférences de facturation des adhérents", exports: [["3", "Exporter les Préférences de Facturation"]] },
  "etape-4": { title: "Étape 4 : Gestion des livraisons cadencées", table: "Livraisons cadencées des adhérents", exports: [["4", "Exporter les livraisons cadencées"]] },
  "etape-5": { title: "Étape 5 : Gestion des Options marketing", table: "Options marketing des adhérents", exports: [["5", "Exporter les Options marketing"]] },
  "etape-6": { title: "Étape 6 : Récapitulatif des commandes", table: "Récapitulatif commandes adhérent", exports: [["6", "Exporter le Récapitulatif des commandes"]] },
};

/** Jauge circulaire de l'original (pur CSS : .progress-circle[data-percentage]). */
function Progress({ pct, label }: { pct: number; label: string }) {
  return (
    <div className="etape-admin text-center">
      <p className="m-b-md"><b>{label}</b></p>
      <div className="progress-circle" data-percentage={pct}>
        <span className="progress-left"><span className="progress-bar" /></span>
        <span className="progress-right"><span className="progress-bar" /></span>
        <div className="progress-value">{pct}%</div>
      </div>
    </div>
  );
}

async function Content({ params }: { params: Promise<{ slug: string; etape: string }> }) {
  const { slug, etape } = await params;
  const E = ETAPES[etape];
  if (!E) notFound();
  const data = await getFollowup(slug);
  if (!data) notFound();
  const { op, pack, members, ops, has4, has5 } = data;
  if (!pack) return <div id="page-operations" className="padding"><h1>{E.title}</h1><Soon what={`${E.title} — ${op.name}`} /></div>;

  const rows: Row[] = members.map((m) => ({
    user_id: m.user_id, adherent: `${m.civility_label ?? ""} ${m.name} ${m.surnames}`.trim(), stores: m.stores, email: m.contact.email ? m.email : null, sms: !!m.contact.sms,
    phone: m.phone, mobile: m.mobile, pack_slug: m.pack_slug, has_order: !!m.order, lines: m.lines, status: status1(m), updated_ts: m.updated_at ? m.updated_at.replace(/^(\d\d)\/(\d\d)\/(\d{4})/, "$3$2$1") : null,
    s1: stepLabel(m, m.steps.s1), s2: stepLabel(m, m.steps.s2), s3: stepLabel(m, m.steps.s3),
    s4: m.order?.cad_refuse ? "Refusé" : stepLabel(m, m.steps.s4), s5: stepLabel(m, m.steps.s5),
    done: !!m.order && !m.order.no_order_all && m.steps.s1,
  }));
  const step = etape === "etape-6" ? 1 : Number(etape.slice(-1));
  const key = (["s1", "s2", "s3", "s4", "s5"] as const)[step - 1];
  const done = members.filter((m) => m.order && (m.order.no_order_all || (m.steps[key] && !m.order.is_draft))).length;
  const pct = members.length ? Math.round((done / members.length) * 100) : 0;
  const exportBtns = E.exports.map(([n, label]) => (
    <a key={n} className="btn btn-bleu-bordure m-b-sm m-r-sm" href={`/api/export/${op.slug}?etape=${n}`}><i className="fa fa-download" />{label}</a>
  ));

  return (
    <div id="page-operations" className="padding">
      <h1>{E.title}</h1>
      <section id="ope-cours">
        <div className="box p-a-lg">
          <div className="row">
            <div className="intro col-12 m-b-md">
              <div className="row">
                <div className="col-md-12">
                  <table className="table">
                    <thead><tr>{ops.map((o) => (
                      <th key={o.id} scope="col">
                        {/* eslint-disable-next-line @next/next/no-img-element -- visuel servi par /visuels, même balisage que l'original */}
                        {o.image && <img className="img-responsive img-op" src={`/visuels/${encodeURIComponent(o.image)}`} alt={`Opération ${o.name}`} />}
                        <h4 className="mt-3">{o.name}</h4>
                      </th>
                    ))}</tr></thead>
                  </table>
                </div>
                <div className={`${etape === "etape-6" ? "col-md-12" : "col-md-6"} text-center text-md-left`}>
                  <h3>Campagne {pack.name}</h3>
                  {etape !== "etape-6" && exportBtns}
                </div>
                {etape !== "etape-6" && (
                  <div className="col-md-4">
                    <Progress pct={pct} label={`AVANCEMENT ÉTAPE ${step}`} />
                  </div>
                )}
              </div>
            </div>
            <div className="tableau-admin col-md-12 m-y-md p-t-md">
              <h4>{E.table}</h4>
              {etape === "etape-1" && <Step1 rows={rows} packId={pack.id} />}
              {etape === "etape-2" && <Step2 rows={rows} packId={pack.id} />}
              {etape === "etape-3" && <Step3 rows={rows} packId={pack.id} />}
              {etape === "etape-4" && <Step4 rows={rows} packId={pack.id} />}
              {etape === "etape-5" && <Step5 rows={rows} packId={pack.id} />}
              {etape === "etape-6" && <Step6 rows={rows} has4={has4} has5={has5} />}
            </div>
            <div className="etapes text-center col-md-12">
              {exportBtns}
              <br />
              <Link className="btn-bleu-underline" href="/tableau-de-bord">Retour au tableau de bord</Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default function Page({ params }: PageProps<"/operations/[slug]/[etape]">) {
  return <Suspense fallback={<div className="padding">Chargement…</div>}><Content params={params} /></Suspense>;
}
