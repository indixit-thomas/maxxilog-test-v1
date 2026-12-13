import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { PackDetails } from "@/components/orig/PackDetails";
import { Step1Form } from "@/components/espace/Step1Form";
import { Step2Form } from "@/components/espace/Step2Form";
import { Step3Form } from "@/components/espace/Step3Form";
import { Step4Choose, Step4Plan, type Step4Store } from "@/components/espace/Step4Form";
import { Step5Form } from "@/components/espace/Step5Form";
import { Flash } from "@/components/orig/Flash";
import { OrigRecap } from "@/components/orig/OrigRecap";
import { getMember } from "@/lib/member";
import {
  cadencedOp, complementaryEnabled, defaultBillings, deliveryWeeks, getQuotes, pallets, getCompanies, getDeliveryChoices, getPoints, getQuotas, getRepiquages, isClosed, loadOrderContext, noOrderVisible,
} from "@/lib/commande";

async function Step({ slug, etape }: { slug: string; etape: string }) {
  const m = await getMember();
  const c = await loadOrderContext(m.jcUserId, slug);
  if (!c) notFound();
  const { pack, ops, stores, order, deliveries, billings, cadences, steps } = c;
  const storeIds = stores.map((s) => s.id);
  // Comme l'outil d'origine, chaque étape se fige une fois validée (un administrateur peut la reprendre).
  const done = { "etape-1": steps.s1, "etape-2": deliveries.length > 0, "etape-3": billings.length > 0, "etape-4": steps.s4, "etape-5": order?.contact_at != null, recapitulatif: true }[etape] ?? true;
  const op4 = cadencedOp(ops);
  if ((etape === "etape-4" && !op4) || (etape === "etape-5" && !steps.has5)) notFound();
  const editable = m.asAdmin || (!isClosed(pack) && !done);
  // Comme l'original, l'adhérent qui ouvre une étape déjà validée est renvoyé vers la prochaine étape à faire (ou le récapitulatif).
  if (!m.asAdmin && etape.startsWith("etape-") && (done || (etape !== "etape-1" && order?.no_order_all))) {
    const next = order?.no_order_all ? undefined : ([["etape-1", steps.s1], ["etape-2", steps.s2], ["etape-3", steps.s3], ["etape-4", !steps.has4 || steps.s4], ["etape-5", !steps.has5 || steps.s5]] as const).find(([, ok]) => !ok)?.[0];
    redirect(`/espace/campagnes/${encodeURIComponent(slug)}/${next ?? "recapitulatif"}`);
  }

  let body: React.ReactNode;
  let head: [string, string] = TITLES[etape] ?? ["", ""];
  if (etape === "sommaire") {
    return (
      <Frame h1={`Sommaire de la Campagne ${pack.name}`} h2="Détails des opérations concernées par la campagne">
        <PackDetails ops={ops} />
        <div className="resume-etapes m-t-lg">
          <h3>La plateforme va successivement enregistrer vos choix au cours des étapes suivantes :</h3>
          <ul>
            <li><b>Étape 1</b> : Repiquages et Quantités de Catalogues</li>
            <li><b>Étape 2</b> : Lieux de livraison des Catalogues.</li>
            <li><b>Étape 3</b> : Modulation de la facturation Catalogues par société.</li>
            {steps.has4 && <li><b>Étape 4</b> (seulement sur les Opérations concernées) : Livraisons fractionnées et devis logistique.</li>}
            {steps.has5 && <li><b>Étape 5</b> : Options Marketing</li>}
          </ul>
        </div>
        <div className="text-center m-t-md actions">
          <Link className="btn btn-rouge-bordure" href="/espace/campagnes">Annuler</Link>{" "}
          <Link className="btn btn-vert" href={`/espace/campagnes/${encodeURIComponent(slug)}/etape-1`}>Continuer</Link>
        </div>
      </Frame>
    );
  }
  if (etape === "etape-1") {
    const [reps, quotas] = await Promise.all([getRepiquages(storeIds), getQuotas(ops, storeIds)]);
    body = <Step1Form slug={slug} packName={pack.name} editable={editable} ops={ops} stores={stores} repiquages={reps} lines={order?.lines ?? []}
      cat={pack.operation_category} quotas={quotas} withQo={complementaryEnabled(ops)}
      noOrder={Object.fromEntries(stores.map((s) => [s.id, noOrderVisible(pack.operation_category, quotas, s.id, ops)]))} />;
  } else if (!order || !steps.s1) {
    body = <p className="text-center">Commencez par valider vos quantités à l&apos;<Link className="bleu" href={`/espace/campagnes/${slug}/etape-1`}>étape 1</Link>.</p>;
  } else if (order.no_order_all && etape !== "recapitulatif") {
    body = <p className="text-center">Vous avez indiqué ne pas commander sur cette campagne : cette étape ne vous concerne pas.</p>;
  } else if (etape === "etape-2") {
    body = <Step2Form slug={slug} packName={pack.name} withQo={complementaryEnabled(ops)} editable={editable} ops={ops} stores={stores} lines={order.lines} deliveries={deliveries} choices={await getDeliveryChoices(storeIds)} />;
  } else if (etape === "etape-3") {
    const [companies, defaults] = await Promise.all([getCompanies(m.jcUserId), defaultBillings(order.id)]);
    body = <Step3Form slug={slug} packName={pack.name} editable={editable} companies={companies} billings={billings} defaults={defaults}
      total={order.amount_repiquage + order.amount_options} />;
  } else if (etape === "etape-4" && op4) {
    const s4: Step4Store[] = stores.flatMap((s) => order.lines.filter((l) => l.store_id === s.id && l.operation_id === op4.id && !l.no_order && l.qs > 0)
      .map((l) => ({ opo_id: l.opo_id, store_id: s.id, name: s.name, qty: l.qs, pallets: pallets(l.qs, op4) })));
    const active = s4.filter((s) => cadences.some((c) => c.opo_id === s.opo_id && c.active));
    const next = steps.has5 ? { href: "etape-5", label: "Passer à l'étape 5" } : { href: "recapitulatif", label: "Voir le récapitulatif" };
    if (order.cad_refuse && !m.asAdmin)
      body = <p className="text-center">Vous avez refusé la livraison cadencée pour cette campagne.{" "}
        <Link className="bleu" href={`/espace/campagnes/${slug}/${next.href}`}>{next.label}</Link></p>;
    else if (!s4.length) body = <p className="text-center">Aucun point de vente ne reçoit l&apos;opération {op4.name} en magasin : cette étape ne vous concerne pas.</p>;
    else if (active.length) {
      head = TITLES["etape-4-plan"];
      body = <Step4Plan slug={slug} editable={editable} stores={active} weeks={deliveryWeeks(op4)} quotes={await getQuotes(active.map((s) => s.store_id))} cadences={cadences} />;
    } else body = <Step4Choose slug={slug} editable={editable} opName={op4.name} stores={s4} cadences={cadences} />;
  } else if (etape === "etape-5") {
    body = <Step5Form slug={slug} packName={pack.name} editable={editable} contact={order.contact_required} />;
  } else {
    body = <OrigRecap ops={ops} stores={stores} order={order} cadences={cadences} has4={steps.has4} has5={steps.has5}
      weekLabel={Object.fromEntries(op4 ? deliveryWeeks(op4).map((w) => [w.week, w.label]) : [])} pdfHref={`/api/recapitulatif/${slug}/${m.jcUserId}`} />;
  }

  const intro = etape === "etape-1" && pack.description_step1 ? <h2 className="m-b-lg bg-red" dangerouslySetInnerHTML={{ __html: pack.description_step1 }} /> : null;
  return (
    <Frame h1={head[0].replace("{pack}", pack.name)} h2={head[1].replace("{pack}", pack.name)} flash={etape !== "recapitulatif"}>
      {!editable && etape !== "recapitulatif" && (
        <div className="alert alert-warning">
          {isClosed(pack) ? "La campagne est close : consultation uniquement." : "Cette étape est validée : elle ne peut plus être modifiée."}
        </div>
      )}
      {m.asAdmin && done && etape !== "recapitulatif" && (
        <div className="alert alert-info">Étape déjà validée par l&apos;adhérent : en tant qu&apos;administrateur, vous pouvez la modifier.</div>
      )}
      {intro}
      {body}
    </Frame>
  );
}

const TITLES: Record<string, [string, string]> = {
  "etape-1": ["Étape 1 - {pack} : Repiquages et quantités", "Choisissez les repiquages et quantités par point de vente"],
  "etape-2": ["Étape 2 - {pack} : Livraison et distribution", "Choisissez les livraisons en magasins et les prestataires de distribution"],
  "etape-3": ["Étape 3 - {pack} : VOS CHOIX DE FACTURATION", "Synthèse de votre facturation"],
  "etape-4": ["Étape 4 - {pack} : Livraison cadencée", "Opération éligible à la livraison cadencée"],
  "etape-4-plan": ["Étape 4 - {pack} : Devis transport", "Choisissez les cadences de livraison par points de vente"],
  "etape-5": ["Étape 5 - {pack} : Options", "Renseigner vos Options Carte Magique"],
  recapitulatif: ["Étape 6 - {pack} : Récapitulatif de la Campagne", "Récapitulatif de la Campagne {pack}"],
};

/** Cadre commun des pages d'étape (#page-etape des gabarits d'origine). */
function Frame({ h1, h2, flash = true, children }: { h1: string; h2: string; flash?: boolean; children: React.ReactNode }) {
  return (
    <div id="page-etape" className="padding">
      <div className="row"><div className="col-12"><h1>{h1}</h1></div></div>
      {flash && <Flash />}
      <section id="contenu-campagne-etape1">
        <div className="row">
          <div className="col-12">
            <h2>{h2}</h2>
            <div className="box p-a-lg">{children}</div>
          </div>
        </div>
      </section>
    </div>
  );
}

async function Content({ params }: { params: PageProps<"/espace/campagnes/[slug]/[etape]">["params"] }) {
  const { slug, etape } = await params;
  if (etape !== "sommaire" && !TITLES[etape]) notFound();
  return <Step slug={slug} etape={etape} />;
}

export default function EtapePage({ params }: PageProps<"/espace/campagnes/[slug]/[etape]">) {
  return <Suspense fallback={<div id="page-etape" className="padding"><p>Chargement…</p></div>}><Content params={params} /></Suspense>;
}
