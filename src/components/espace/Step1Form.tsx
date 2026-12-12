"use client";
import { useActionState, useState } from "react";
import { saveStep1, type StepState } from "@/app/espace/campagnes/[slug]/actions";
import type { Line, Operation, Repiquage, Store } from "@/lib/commande";
import { Feedback, eur, num } from "./common";

type Cell = { no: boolean; rep: string; qs: string; qp: string; qo: string };

export function Step1Form(props: {
  slug: string; editable: boolean; ops: Operation[]; stores: Store[]; repiquages: Record<string, Repiquage[]>;
  lines: Line[]; noOrderAll: boolean; intro: string | null;
}) {
  const { slug, editable, ops, stores, repiquages, lines } = props;
  const [state, action, pending] = useActionState<StepState, FormData>(saveStep1.bind(null, slug), undefined);
  const [noAll, setNoAll] = useState(props.noOrderAll);
  const [cells, setCells] = useState<Record<string, Cell>>(() => {
    const init: Record<string, Cell> = {};
    for (const s of stores)
      for (const o of ops) {
        const l = lines.find((x) => x.store_id === s.id && x.operation_id === o.id);
        const reps = repiquages[String(s.id)] ?? [];
        init[`${s.id}_${o.id}`] = {
          no: l?.no_order ?? false,
          rep: String(l?.repiquage_id ?? reps.find((r) => r.code === "ADHERENT")?.id ?? reps[0]?.id ?? ""),
          qs: l && !l.no_order ? String(l.qs) : "", qp: l && !l.no_order ? String(l.qp || "") : "", qo: l && !l.no_order ? String(l.qo || "") : "",
        };
      }
    return init;
  });
  const set = (k: string, patch: Partial<Cell>) => setCells((c) => ({ ...c, [k]: { ...c[k], ...patch } }));
  const amount = (o: Operation, c: Cell) =>
    c.no ? 0 : Math.round((num(c.qs) * o.price_store + num(c.qp) * o.price_primary + num(c.qo) * o.price_complementary) * 100) / 100;
  const total = noAll ? 0 : stores.reduce((a, s) => a + ops.reduce((b, o) => b + amount(o, cells[`${s.id}_${o.id}`]), 0), 0);
  const dis = !editable || pending;

  return (
    <form action={action} className="px-5 pb-6">
      {props.intro && <div className="mb-4 text-[14px]" dangerouslySetInnerHTML={{ __html: props.intro }} />}
      <label className="mb-5 flex items-center gap-3 bg-gray-50 px-4 py-3 text-[15px]">
        <input type="checkbox" name="no_order_all" checked={noAll} disabled={dis} onChange={(e) => setNoAll(e.target.checked)} className="h-4 w-4" />
        Je ne commande pas sur cette campagne
      </label>

      {!noAll && stores.map((s) => (
        <div key={s.id} className="mb-6 border border-gray-200">
          <p className="bg-navy px-4 py-3 font-semibold text-white">{s.name} <span className="font-normal opacity-80">– code {s.code}{s.city ? ` – ${s.city}` : ""}</span></p>
          <table className="w-full text-[14px]">
            <thead className="bg-gray-50 text-left">
              <tr>
                <th className="px-3 py-2">Opération</th>
                <th className="px-3 py-2">Pas de commande</th>
                <th className="px-3 py-2">Repiquage</th>
                <th className="px-3 py-2">Qté magasin</th>
                {ops.some((o) => o.has_primary) && <th className="px-3 py-2">Qté zone primaire</th>}
                {ops.some((o) => o.has_complementary) && <th className="px-3 py-2">Qté zone complémentaire</th>}
                <th className="px-3 py-2 text-right">Montant HT</th>
              </tr>
            </thead>
            <tbody>
              {ops.map((o) => {
                const k = `${s.id}_${o.id}`, c = cells[k];
                const reps = repiquages[String(s.id)] ?? [];
                const qty = num(c.qs) + num(c.qp) + num(c.qo);
                const rep = reps.find((r) => String(r.id) === c.rep);
                const warn = !c.no && !!rep?.min_checked && !!o.min_by_repiquage && qty > 0 && qty < o.min_by_repiquage;
                const qtyInput = (field: "qs" | "qp" | "qo") => (
                  <input name={`${field}_${k}`} inputMode="numeric" value={c[field]} disabled={dis || c.no}
                    onChange={(e) => set(k, { [field]: e.target.value.replace(/[^\d]/g, "") })}
                    className="input w-28 text-right" placeholder="0" step={o.nb_by_package ?? 1} />
                );
                return (
                  <tr key={k} className="border-t border-gray-100 align-top">
                    <td className="px-3 py-3">
                      <b>{o.name}</b>
                      <p className="text-[12px] text-gray-500">
                        Colis de {o.nb_by_package ?? 1} ex.{o.min_by_order ? ` · minimum ${o.min_by_order} ex.` : ""} · {eur(o.price_store, 4)} / ex.
                      </p>
                    </td>
                    <td className="px-3 py-3">
                      <input type="checkbox" name={`no_${k}`} checked={c.no} disabled={dis} onChange={(e) => set(k, { no: e.target.checked })} className="h-4 w-4" />
                    </td>
                    <td className="px-3 py-3">
                      {o.has_repiquage ? (
                        <select name={`rep_${k}`} value={c.rep} disabled={dis || c.no} onChange={(e) => set(k, { rep: e.target.value })} className="input">
                          {reps.map((r) => <option key={r.id} value={r.id}>{r.code === "ADHERENT" ? `Adhérent – ${r.name}` : r.name}</option>)}
                        </select>
                      ) : <span className="text-gray-400">–</span>}
                      {warn && <p className="mt-1 text-[12px] text-amber-700">Minimum conseillé : {o.min_by_repiquage} ex. pour ce repiquage.</p>}
                    </td>
                    <td className="px-3 py-3">{qtyInput("qs")}</td>
                    {ops.some((x) => x.has_primary) && <td className="px-3 py-3">{o.has_primary ? qtyInput("qp") : "–"}</td>}
                    {ops.some((x) => x.has_complementary) && <td className="px-3 py-3">{o.has_complementary ? qtyInput("qo") : "–"}</td>}
                    <td className="px-3 py-3 text-right font-semibold">{eur(amount(o, c))}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ))}

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-gray-200 pt-4">
        <p className="text-[18px]">Budget indicatif : <b>{eur(total)}</b> HT</p>
        {editable && <button className="btn-solid px-7 py-3" disabled={pending}>{pending ? "Enregistrement…" : "Enregistrer l'étape 1"}</button>}
      </div>
      <p className="mt-2 text-[12px] text-gray-500">Les quantités sont arrondies au colis supérieur à l&apos;enregistrement.</p>
      <Feedback state={state} next={`/espace/campagnes/${slug}/etape-2`} nextLabel="Passer à l'étape 2" />
    </form>
  );
}
