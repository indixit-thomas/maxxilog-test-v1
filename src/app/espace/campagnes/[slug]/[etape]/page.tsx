import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageTitle, Band, fmtDate } from "@/components/ui";
import { StepCards, STEP_DEFS } from "@/components/espace/StepCards";
import { Step1Form } from "@/components/espace/Step1Form";
import { Step2Form } from "@/components/espace/Step2Form";
import { Step3Form } from "@/components/espace/Step3Form";
import { Step4Choose, Step4Plan, type Step4Store } from "@/components/espace/Step4Form";
import { Step5Form } from "@/components/espace/Step5Form";
import { Recap } from "@/components/espace/Recap";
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

  let body: React.ReactNode;
  if (etape === "etape-1") {
    const [reps, quotas] = await Promise.all([getRepiquages(storeIds), getQuotas(ops, storeIds)]);
    body = <Step1Form slug={slug} editable={editable} ops={ops} stores={stores} repiquages={reps} lines={order?.lines ?? []}
      intro={pack.description_step1} cat={pack.operation_category} quotas={quotas} withQo={complementaryEnabled(ops)}
      noOrder={Object.fromEntries(stores.map((s) => [s.id, noOrderVisible(pack.operation_category, quotas, s.id, ops)]))} />;
  } else if (!order || !steps.s1) {
    body = <p className="p-8 text-center text-gray-600">Commencez par valider vos quantités à l&apos;<Link className="text-brand underline" href={`/espace/campagnes/${slug}/etape-1`}>étape 1</Link>.</p>;
  } else if (order.no_order_all && etape !== "recapitulatif") {
    body = <p className="p-8 text-center text-gray-600">Vous avez indiqué ne pas commander sur cette campagne : cette étape ne vous concerne pas.</p>;
  } else if (etape === "etape-2") {
    body = <Step2Form slug={slug} editable={editable} ops={ops} stores={stores} lines={order.lines} deliveries={deliveries} choices={await getDeliveryChoices(storeIds)} />;
  } else if (etape === "etape-3") {
    const [companies, defaults] = await Promise.all([getCompanies(m.jcUserId), defaultBillings(order.id)]);
    body = <Step3Form slug={slug} editable={editable} companies={companies} billings={billings} defaults={defaults}
      total={order.amount_repiquage + order.amount_options} />;
  } else if (etape === "etape-4" && op4) {
    const s4: Step4Store[] = stores.flatMap((s) => order.lines.filter((l) => l.store_id === s.id && l.operation_id === op4.id && !l.no_order && l.qs > 0)
      .map((l) => ({ opo_id: l.opo_id, store_id: s.id, name: s.name, qty: l.qs, pallets: pallets(l.qs, op4) })));
    const active = s4.filter((s) => cadences.some((c) => c.opo_id === s.opo_id && c.active));
    const next = steps.has5 ? { href: "etape-5", label: "Passer à l'étape 5" } : { href: "recapitulatif", label: "Voir le récapitulatif" };
    if (order.cad_refuse && !m.asAdmin)
      body = <p className="p-8 text-center text-gray-600">Vous avez refusé la livraison cadencée pour cette campagne.{" "}
        <Link className="text-brand underline" href={`/espace/campagnes/${slug}/${next.href}`}>{next.label}</Link></p>;
    else if (!s4.length) body = <p className="p-8 text-center text-gray-600">Aucun point de vente ne reçoit l&apos;opération {op4.name} en magasin : cette étape ne vous concerne pas.</p>;
    else if (active.length)
      body = <Step4Plan slug={slug} editable={editable} stores={active} weeks={deliveryWeeks(op4)} quotes={await getQuotes(active.map((s) => s.store_id))} cadences={cadences} />;
    else body = <Step4Choose slug={slug} editable={editable} opName={op4.name} stores={s4} cadences={cadences} />;
  } else if (etape === "etape-5") {
    body = <Step5Form slug={slug} packName={pack.name} editable={editable} contact={order.contact_required} />;
  } else {
    const [points, companies] = await Promise.all([getPoints(storeIds), getCompanies(m.jcUserId)]);
    body = <Recap ops={ops} stores={stores} order={order} deliveries={deliveries} billings={billings} cadences={cadences}
      points={[...points.own, ...points.distributors]} companies={companies} printHref={`/impression/${slug}/${m.jcUserId}`} pdfHref={`/api/recapitulatif/${slug}/${m.jcUserId}`} />;
  }

  return (
    <section className="mx-5 mb-8 bg-white">
      <Band>
        <span className="badge-red mr-3">{pack.slug}</span>{pack.name}
        <span className="ml-3 text-[15px] font-normal opacity-90">du {fmtDate(pack.validity_start_date)} au {fmtDate(pack.validity_end_date)}</span>
      </Band>
      <StepCards pack={pack} steps={steps} current={etape} />
      {!editable && etape !== "recapitulatif" && (
        <p className="mx-5 mb-4 bg-amber-50 px-4 py-3 text-[14px] text-amber-900">
          {isClosed(pack) ? "La campagne est close : consultation uniquement." : "Cette étape est validée : elle ne peut plus être modifiée."}
        </p>
      )}
      {m.asAdmin && done && etape !== "recapitulatif" && (
        <p className="mx-5 mb-4 bg-blue-50 px-4 py-3 text-[14px] text-blue-900">Étape déjà validée par l&apos;adhérent : en tant qu&apos;administrateur, vous pouvez la modifier.</p>
      )}
      {body}
    </section>
  );
}

async function Content({ params }: { params: PageProps<"/espace/campagnes/[slug]/[etape]">["params"] }) {
  const { slug, etape } = await params;
  const def = STEP_DEFS.find((d) => d.key === etape);
  if (!def) notFound();
  return (
    <>
      <PageTitle>{def.title} – {def.sub}</PageTitle>
      <Suspense fallback={<p className="px-5">Chargement…</p>}><Step slug={slug} etape={etape} /></Suspense>
    </>
  );
}

export default function EtapePage({ params }: PageProps<"/espace/campagnes/[slug]/[etape]">) {
  return <Suspense fallback={<p className="px-5 pt-5">Chargement…</p>}><Content params={params} /></Suspense>;
}
