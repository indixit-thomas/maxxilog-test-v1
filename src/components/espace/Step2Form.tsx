"use client";
import { useActionState } from "react";
import { saveStep2, type StepState } from "@/app/espace/campagnes/[slug]/actions";
import type { Delivery, Line, Operation, Store } from "@/lib/commande-rules";
import { Feedback } from "./common";

type Choice = { id: number; name: string; city: string | null };
const BANDS = [
  { type: 1, title: "LIVRAISONS EN MAGASIN", qty: (l: Line) => l.qs, placeholder: "Définissez vos lieux de livraison pour vos exemplaires MAGASIN" },
  { type: 2, title: "DISTRIBUTION ZONE PRIMAIRE", qty: (l: Line) => l.qp, placeholder: "Définissez vos lieux de livraison pour vos exemplaires ZONE PRIMAIRE" },
  { type: 3, title: "DISTRIBUTION ZONE COMPLÉMENTAIRE OU TOTALE", qty: (l: Line) => l.qo, placeholder: "Définissez vos lieux de livraison pour vos exemplaires ZONE COMPLÉMENTAIRE OU TOTALE" },
] as const;

export function Step2Form({ slug, editable, ops, stores, lines, deliveries, choices }: {
  slug: string; editable: boolean; ops: Operation[]; stores: Store[]; lines: Line[]; deliveries: Delivery[];
  choices: Record<1 | 2 | 3, Choice[]>;
}) {
  const [state, action, pending] = useActionState<StepState, FormData>(saveStep2.bind(null, slug), undefined);
  const active = lines.filter((l) => !l.no_order);
  const confirmSave = (e: React.MouseEvent) => {
    if (!confirm("Vous allez valider vos lieux de livraison : il ne sera plus possible de les modifier par la suite.")) e.preventDefault();
  };

  return (
    <form action={action} className="px-5 pb-6 text-[14px]">
      {BANDS.filter((b) => active.some((l) => b.qty(l) > 0)).map((b) => (
        <div key={b.type} className="mb-6 border border-gray-200">
          <p className="bg-navy px-4 py-3 font-semibold text-white">{b.title}</p>
          <table className="w-full">
            <thead className="bg-gray-50 text-left"><tr><th className="px-3 py-2">Magasin</th>{ops.map((o) => <th key={o.id} className="px-3 py-2">{o.name}</th>)}</tr></thead>
            <tbody>
              {stores.map((s) => (
                <tr key={s.id} className="border-t border-gray-100 align-top">
                  <td className="px-3 py-2">{s.name}</td>
                  {ops.map((o) => {
                    const l = active.find((x) => x.store_id === s.id && x.operation_id === o.id);
                    const qty = l ? b.qty(l) : 0;
                    if (!l || !qty) return <td key={o.id} className="px-3 py-2 text-gray-400">0 exemplaire</td>;
                    const list = choices[b.type];
                    const saved = deliveries.find((d) => d.opo_id === l.opo_id && d.type === b.type)?.delivery_point_id;
                    return (
                      <td key={o.id} className="px-3 py-2">
                        <select name={`d${b.type}_${l.opo_id}`} required disabled={!editable || pending} className="input w-full"
                          defaultValue={String(saved ?? (list.length === 1 ? list[0].id : ""))}>
                          <option value="">{b.placeholder}</option>
                          {list.map((p) => <option key={p.id} value={p.id}>{p.name}{p.city ? ` – ${p.city}` : ""}</option>)}
                        </select>
                        <p className="mt-1 text-gray-600">{qty.toLocaleString("fr-FR")} exemplaires</p>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
      {editable && <div className="text-right"><button className="btn-solid px-7 py-3" disabled={pending} onClick={confirmSave}>{pending ? "Enregistrement…" : "Valider mes lieux de livraison"}</button></div>}
      <Feedback state={state} />
    </form>
  );
}
