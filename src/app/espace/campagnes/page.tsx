import { Suspense } from "react";
import { PageTitle, Band, fmtDate } from "@/components/ui";
import { StepCards } from "@/components/espace/StepCards";
import { OperationSheet } from "@/components/espace/OperationSheet";
import { Cover } from "@/components/Cover";
import { getMember } from "@/lib/member";
import { getMemberPacks, loadOrderContext } from "@/lib/commande";

async function PackBlock({ uid, slug }: { uid: number; slug: string }) {
  const c = await loadOrderContext(uid, slug);
  if (!c) return null;
  const { pack, ops, steps, order } = c;
  return (
    <section className="mx-5 mb-8 bg-white">
      <Band>
        <span className="badge-red mr-3">{pack.slug}</span>
        {pack.name}
        <span className="ml-3 text-[15px] font-normal opacity-90">du {fmtDate(pack.validity_start_date)} au {fmtDate(pack.validity_end_date)}</span>
      </Band>
      {pack.description && <div className="prose max-w-none px-5 pt-4 text-[14px]" dangerouslySetInnerHTML={{ __html: pack.description }} />}
      {ops.some((o) => o.image) && (
        <div className="flex flex-wrap gap-6 px-5 pt-5">
          {ops.map((o) => <figure key={o.id} className="text-center"><Cover image={o.image} name={o.name} className="h-[180px]" /><figcaption className="mt-1 text-[13px]">{o.name}</figcaption></figure>)}
        </div>
      )}
      <StepCards pack={pack} steps={steps} />
      {order && !order.is_draft && <p className="px-5 pb-2 text-[14px] font-semibold text-teal">Commande validée{order.updated_at ? ` (dernière modification le ${order.updated_at})` : ""}.</p>}
      {order?.no_order_all && <p className="px-5 pb-2 text-[14px] text-gray-600">Vous avez indiqué ne pas commander sur cette campagne.</p>}
      <details className="px-5 pb-5">
        <summary className="cursor-pointer py-2 text-[15px] font-semibold text-brand">Détails de la campagne – opérations concernées</summary>
        {ops.map((o) => <OperationSheet key={o.id} op={o} />)}
      </details>
    </section>
  );
}

async function List() {
  const m = await getMember();
  const { open } = await getMemberPacks(m.jcUserId);
  if (!open.length)
    return <p className="mx-5 bg-white p-10 text-center text-gray-500">Aucune campagne n&apos;est ouverte en ce moment. Retrouvez vos commandes passées dans « Mon Historique ».</p>;
  return <>{open.map((p) => <PackBlock key={p.id} uid={m.jcUserId} slug={p.slug} />)}</>;
}

export default function Campagnes() {
  return (
    <>
      <PageTitle>Gestion des Campagnes</PageTitle>
      <Suspense fallback={<p className="px-5">Chargement…</p>}><List /></Suspense>
    </>
  );
}
