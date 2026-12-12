"use client";
import { useActionState, useState } from "react";
import { saveStep2, type StepState } from "@/app/espace/campagnes/[slug]/actions";
import type { Delivery, Line, Operation, Point, Store } from "@/lib/commande";
import { Feedback, num } from "./common";

export function Step2Form(props: {
  slug: string; editable: boolean; ops: Operation[]; stores: Store[]; lines: Line[]; deliveries: Delivery[];
  points: { own: Point[]; distributors: Point[] };
}) {
  const { slug, editable, ops, stores, deliveries, points } = props;
  const lines = props.lines.filter((l) => !l.no_order && l.qs + l.qp + l.qo > 0);
  const [state, action, pending] = useActionState<StepState, FormData>(saveStep2.bind(null, slug), undefined);

  // Lieux proposés pour un magasin : les siens d'abord, puis ceux de ses autres magasins
  const placesFor = (storeId: number) => {
    const mine = points.own.filter((p) => p.store_id === storeId);
    const others = points.own.filter((p) => p.store_id !== storeId && !mine.some((m) => m.id === p.id));
    return [...mine, ...others.filter((p, i, a) => a.findIndex((x) => x.id === p.id) === i)];
  };
  const [qty, setQty] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    for (const l of lines) {
      const existing = deliveries.filter((d) => d.opo_id === l.opo_id && d.type === 1);
      if (existing.length) for (const d of existing) init[`${l.opo_id}_${d.delivery_point_id}`] = String(d.quantity);
      else {
        const first = placesFor(l.store_id)[0];
        if (first) init[`${l.opo_id}_${first.id}`] = String(l.qs);
      }
    }
    return init;
  });
  const dis = !editable || pending;

  if (!lines.length) return <p className="p-8 text-center text-gray-600">Aucune quantité commandée : pas de livraison à prévoir.</p>;

  return (
    <form action={action} className="px-5 pb-6">
      {lines.map((l) => {
        const s = stores.find((x) => x.id === l.store_id)!, o = ops.find((x) => x.id === l.operation_id)!;
        const places = placesFor(l.store_id);
        const shown = [...places, ...points.own.filter((p) => qty[`${l.opo_id}_${p.id}`] && !places.some((x) => x.id === p.id))];
        const sum = shown.reduce((a, p) => a + num(qty[`${l.opo_id}_${p.id}`]), 0);
        const dist = (type: 2 | 3) => deliveries.find((d) => d.opo_id === l.opo_id && d.type === type)?.delivery_point_id;
        return (
          <div key={l.opo_id} className="mb-6 border border-gray-200">
            <p className="bg-navy px-4 py-3 font-semibold text-white">{s.name} <span className="font-normal opacity-80">– {o.name}</span></p>
            <div className="p-4 text-[14px]">
              <p className="mb-2 font-semibold">Quantité magasin : {l.qs} ex. à répartir
                <span className={`ml-3 ${sum === l.qs ? "text-teal" : "text-red"}`}>(réparti : {sum})</span></p>
              {places.length === 0 && <p className="text-red">Aucun lieu de livraison n&apos;est rattaché à ce magasin : contactez le support.</p>}
              <table className="w-full">
                <tbody>
                  {shown.map((p) => (
                    <tr key={p.id} className="border-t border-gray-100">
                      <td className="py-2">{p.name} <span className="text-gray-500">– {p.type ?? "Autre"}{p.city ? `, ${p.zip_code ?? ""} ${p.city}` : ""}</span></td>
                      <td className="w-40 py-2 text-right">
                        <input name={`d1_${l.opo_id}_${p.id}`} inputMode="numeric" className="input w-28 text-right" placeholder="0" disabled={dis}
                          value={qty[`${l.opo_id}_${p.id}`] ?? ""} onChange={(e) => setQty((q) => ({ ...q, [`${l.opo_id}_${p.id}`]: e.target.value.replace(/[^\d]/g, "") }))} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {([[2, l.qp, "zone primaire"], [3, l.qo, "zone complémentaire"]] as const).filter(([, n]) => n > 0).map(([type, n, label]) => (
                <label key={type} className="mt-4 block">
                  <span className="font-semibold">Distributeur pour la {label} ({n} ex.)</span>
                  <select name={`d${type}_${l.opo_id}`} defaultValue={dist(type) ?? ""} disabled={dis} className="input mt-1 block w-full max-w-[520px]">
                    <option value="">– Choisir un distributeur –</option>
                    {points.distributors.map((p) => <option key={p.id} value={p.id}>{p.name}{p.city ? ` – ${p.city}` : ""}</option>)}
                  </select>
                </label>
              ))}
            </div>
          </div>
        );
      })}
      {editable && <div className="text-right"><button className="btn-solid px-7 py-3" disabled={pending}>{pending ? "Enregistrement…" : "Enregistrer l'étape 2"}</button></div>}
      <Feedback state={state} next={`/espace/campagnes/${slug}/etape-3`} nextLabel="Passer à l'étape 3" />
    </form>
  );
}
