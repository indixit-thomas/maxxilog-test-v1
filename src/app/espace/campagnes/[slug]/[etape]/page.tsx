import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageTitle, Band, fmtDate } from "@/components/ui";
import { StepCards, STEP_DEFS } from "@/components/espace/StepCards";
import { Step1Form } from "@/components/espace/Step1Form";
import { Step2Form } from "@/components/espace/Step2Form";
import { Step3Form } from "@/components/espace/Step3Form";
import { Recap } from "@/components/espace/Recap";
import { getMember } from "@/lib/member";
import { getCompanies, getPoints, getRepiquages, isOpen, loadOrderContext } from "@/lib/commande";

async function Step({ slug, etape }: { slug: string; etape: string }) {
  const m = await getMember();
  const c = await loadOrderContext(m.jcUserId, slug);
  if (!c) notFound();
  const { pack, ops, stores, order, deliveries, billings, steps } = c;
  const def = STEP_DEFS.find((d) => d.key === etape)!;
  const editable = isOpen(pack, def.deadline(pack)) && !(etape === "recapitulatif" && steps.validated);
  const storeIds = stores.map((s) => s.id);

  let body: React.ReactNode;
  if (etape === "etape-1") {
    const reps = await getRepiquages(storeIds);
    body = <Step1Form slug={slug} editable={editable} ops={ops} stores={stores}
      repiquages={Object.fromEntries(reps)} lines={order?.lines ?? []} noOrderAll={order?.no_order_all ?? false}
      intro={pack.description_step1} />;
  } else if (!order || !steps.s1) {
    body = <p className="p-8 text-center text-gray-600">Commencez par l&apos;<Link className="text-brand underline" href={`/espace/campagnes/${slug}/etape-1`}>étape 1</Link> : saisissez vos quantités.</p>;
  } else if (etape === "etape-2") {
    const points = await getPoints(storeIds);
    body = <Step2Form slug={slug} editable={editable} ops={ops} stores={stores} lines={order.lines} deliveries={deliveries} points={points} />;
  } else if (etape === "etape-3") {
    const companies = await getCompanies(m.jcUserId);
    body = <Step3Form slug={slug} editable={editable} companies={companies} billings={billings}
      total={order.amount_repiquage + order.amount_options} />;
  } else {
    const [points, companies] = await Promise.all([getPoints(storeIds), getCompanies(m.jcUserId)]);
    body = <Recap slug={slug} editable={editable} ops={ops} stores={stores} order={order} deliveries={deliveries}
      billings={billings} steps={steps} points={[...points.own, ...points.distributors]} companies={companies}
      printHref={`/impression/${slug}/${m.jcUserId}`} open={isOpen(pack, pack.order_deadline)} />;
  }

  return (
    <section className="mx-5 mb-8 bg-white">
      <Band>
        <span className="badge-red mr-3">{pack.slug}</span>{pack.name}
        <span className="ml-3 text-[15px] font-normal opacity-90">du {fmtDate(pack.validity_start_date)} au {fmtDate(pack.validity_end_date)}</span>
      </Band>
      <StepCards pack={pack} steps={steps} current={etape} />
      {!editable && etape !== "recapitulatif" && (
        <p className="mx-5 mb-4 bg-amber-50 px-4 py-3 text-[14px] text-amber-900">La date butoir de cette étape est passée : consultation uniquement.</p>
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
