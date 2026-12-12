import { fmtNum } from "@/components/ui";
import type { Billing, Company, Delivery, Line, Operation, Order, Point, Steps, Store } from "@/lib/commande";
import { ValidateButton } from "./ValidateButton";

const eur = (n: number) => n.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace(/ | /g, " ") + " €";
const TYPES: Record<number, string> = { 1: "Magasin", 2: "Zone primaire", 3: "Zone complémentaire" };

export function Recap({ slug, editable, ops, stores, order, deliveries, billings, steps, points, companies, printHref, open }: {
  /** campagne encore modifiable (avant la date butoir de l'étape 1) */ open?: boolean; printHref?: string; slug: string; editable: boolean; ops: Operation[]; stores: Store[]; order: Order; deliveries: Delivery[];
  billings: Billing[]; steps: Steps; points: Point[]; companies: Company[];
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
        {printHref && <p className="mb-3 print:hidden"><a href={printHref} target="_blank" className="text-[14px] text-brand underline">Version imprimable / PDF</a></p>}
        {steps.validated ? (
          <p className="font-semibold text-teal">Commande validée{order.updated_at ? ` le ${order.updated_at}` : ""}.
            {open && " Vous pouvez encore la modifier jusqu'aux dates butoir : elle repassera alors en brouillon."}</p>
        ) : editable ? (
          <ValidateButton slug={slug} ready={steps.s1 && steps.s2 && steps.s3} />
        ) : <p className="text-gray-500">La campagne est close.</p>}
      </div>
    </div>
  );
}
