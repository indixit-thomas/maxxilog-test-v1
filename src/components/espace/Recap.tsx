import { fmtNum } from "@/components/ui";
import type { Billing, Cadence, Delivery, Line, Operation, Order, Store } from "@/lib/commande-rules";

const eur = (n: number) => n.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace(/ | /g, " ") + " €";
const TYPES: Record<number, string> = { 1: "Magasin", 2: "Zone primaire", 3: "Zone complémentaire" };

export function Recap({ ops, stores, order, deliveries, billings, points, companies, printHref, pdfHref, cadences = [] }: {
  printHref?: string; pdfHref?: string; cadences?: Cadence[]; ops: Operation[]; stores: Store[]; order: Order; deliveries: Delivery[];
  billings: Billing[]; points: { id: number; name: string }[]; companies: { id: number; name: string }[];
}) {
  const active = (l: Line) => !l.no_order && l.qs + l.qp + l.qo > 0;
  const total = order.amount_repiquage + order.amount_options;
  const pointName = (id: number) => points.find((p) => p.id === id)?.name ?? `Point n° ${id}`;
  return (
    <div className="px-5 pb-6 text-[14px]">
      {order.no_order_all ? (
        <p className="bg-gray-50 p-6 text-center">Vous avez indiqué ne pas commander sur cette campagne.</p>
      ) : (
        <table className="w-full">
          <thead className="bg-gray-50 text-left">
            <tr>
              <th className="px-3 py-2">Magasin</th><th className="px-3 py-2">Opération</th><th className="px-3 py-2 text-right">Qté magasin</th>
              <th className="px-3 py-2 text-right">Zone primaire</th><th className="px-3 py-2 text-right">Zone compl.</th>
              <th className="px-3 py-2">Livraison</th><th className="px-3 py-2 text-right">Montant HT</th>
            </tr>
          </thead>
          <tbody>
            {stores.flatMap((s) => ops.map((o) => {
              const l = order.lines.find((x) => x.store_id === s.id && x.operation_id === o.id);
              if (!l) return null;
              return (
                <tr key={`${s.id}_${o.id}`} className="border-t border-gray-100 align-top">
                  <td className="px-3 py-2">{s.name}</td>
                  <td className="px-3 py-2">{o.name}</td>
                  {active(l) ? (
                    <>
                      <td className="px-3 py-2 text-right">{fmtNum(l.qs)}</td>
                      <td className="px-3 py-2 text-right">{l.qp ? fmtNum(l.qp) : "–"}</td>
                      <td className="px-3 py-2 text-right">{l.qo ? fmtNum(l.qo) : "–"}</td>
                      <td className="px-3 py-2">
                        {deliveries.filter((d) => d.opo_id === l.opo_id && d.quantity > 0).map((d) => (
                          <p key={`${d.type}_${d.delivery_point_id}`}>{TYPES[d.type]} : {fmtNum(d.quantity)} ex. → {pointName(d.delivery_point_id)}</p>
                        ))}
                      </td>
                      <td className="px-3 py-2 text-right font-semibold">{eur(l.price)}</td>
                    </>
                  ) : <td colSpan={5} className="px-3 py-2 text-gray-500">Pas de commande</td>}
                </tr>
              );
            }))}
          </tbody>
        </table>
      )}
      {ops.some((o) => o.has_cadenced) && !order.no_order_all && (
        <div className="mt-6">
          <p className="mb-2 font-semibold">Livraison cadencée</p>
          {order.cad_refuse ? <p className="text-gray-600">Livraison cadencée refusée.</p>
            : !cadences.some((c) => c.rows.length) ? <p className="text-gray-500">–</p>
            : cadences.filter((c) => c.rows.length).map((c) => (
              <div key={c.opo_id} className="mb-2">
                <p>{stores.find((s) => s.id === c.store_id)?.name}</p>
                {c.rows.map((r, i) => (
                  <p key={i} className="flex max-w-[520px] justify-between border-b border-gray-100 py-1 pl-4 text-gray-700">
                    <span>Semaine {r.week} : {r.quantity} palette(s)</span><span>{eur(r.amount)}</span>
                  </p>
                ))}
              </div>
            ))}
          {order.cad_total > 0 && <p className="mt-2 font-semibold">Devis transport : {eur(order.cad_total)} HT (facturé directement par Maxxilog)</p>}
        </div>
      )}
      {ops.some((o) => o.has_contact) && !order.no_order_all && (
        <div className="mt-6">
          <p className="mb-2 font-semibold">Options Carte Magique</p>
          <p className="text-gray-700">{order.contact_required === null ? "–"
            : order.contact_required ? "Je souhaite être contacté par le Service Carte Magique." : "Je ne souhaite pas être contacté par le Service Carte Magique."}</p>
        </div>
      )}
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <div>
          <p className="mb-2 font-semibold">Facturation</p>
          {billings.length ? billings.map((b) => (
            <p key={b.company_id} className="flex justify-between border-b border-gray-100 py-1">
              <span>{companies.find((c) => c.id === b.company_id)?.name ?? `Société n° ${b.company_id}`}</span><span>{eur(b.amount)}</span>
            </p>
          )) : <p className="text-gray-500">–</p>}
        </div>
        <div className="bg-gray-50 p-4 text-right">
          <p className="text-[13px] text-gray-500">Budget indicatif (hors taxe recyclage et transport)</p>
          <p className="text-[26px] font-semibold">{eur(total)} HT</p>
        </div>
      </div>
      <div className="mt-6 text-right">
        {(printHref || pdfHref) && (
          <p className="mb-3 flex justify-end gap-6 print:hidden">
            {pdfHref && <a href={pdfHref} target="_blank" className="text-[14px] text-brand underline">Télécharger le récapitulatif (PDF)</a>}
            {printHref && <a href={printHref} target="_blank" className="text-[14px] text-brand underline">Version imprimable</a>}
          </p>
        )}
        {!order.is_draft && <p className="font-semibold text-teal">Commande prise en compte{order.updated_at ? ` (dernière modification le ${order.updated_at})` : ""}.</p>}
      </div>
    </div>
  );
}
