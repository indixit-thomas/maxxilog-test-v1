import { Suspense } from "react";
import Link from "next/link";
import { PageTitle, Band, fmtDate } from "@/components/ui";
import { OperationSheet } from "@/components/espace/OperationSheet";
import { getMember } from "@/lib/member";
import { getMemberPacks, getOperations, getOrder } from "@/lib/commande";

const eur = (n: number) => n.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace(/ | /g, " ") + " €";

async function List() {
  const m = await getMember();
  const { past } = await getMemberPacks(m.jcUserId);
  if (!past.length) return <p className="mx-5 bg-white p-10 text-center text-gray-500">Aucune campagne passée.</p>;
  const blocks = await Promise.all(past.map(async (p) => ({ p, order: await getOrder(m.jcUserId, p.id), ops: await getOperations(p.id) })));
  return (
    <>
      {blocks.map(({ p, order, ops }) => {
        const qty = order?.lines.filter((l) => !l.no_order).reduce((a, l) => a + l.qs + l.qp + l.qo, 0) ?? 0;
        const status = !order ? "Pas de réponse" : order.no_order_all || qty === 0 ? "Pas de commande" : order.is_draft ? "Commande non validée" : "Commande validée";
        return (
          <section key={p.id} className="mx-5 mb-6 bg-white">
            <Band>
              <span className="badge-red mr-3">{p.slug}</span>{p.name}
              <span className="ml-3 text-[15px] font-normal opacity-90">du {fmtDate(p.validity_start_date)} au {fmtDate(p.validity_end_date)}</span>
            </Band>
            <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 text-[15px]">
              <p><b>{status}</b>{qty > 0 && <> – {qty.toLocaleString("fr-FR")} exemplaires – {eur((order?.amount_repiquage ?? 0) + (order?.amount_options ?? 0))} HT</>}</p>
              {order && qty > 0 && <Link className="btn-outline px-5 py-2" href={`/espace/campagnes/${p.slug}/recapitulatif`}>Voir le récapitulatif</Link>}
            </div>
            <details className="px-5 pb-5">
              <summary className="cursor-pointer py-2 text-[15px] font-semibold text-brand">Fiche technique des opérations</summary>
              {ops.map((o) => <OperationSheet key={o.id} op={o} />)}
            </details>
          </section>
        );
      })}
    </>
  );
}

export default function Historique() {
  return (
    <>
      <PageTitle>Mon historique de commande</PageTitle>
      <Suspense fallback={<p className="px-5">Chargement…</p>}><List /></Suspense>
    </>
  );
}
