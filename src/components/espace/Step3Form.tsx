"use client";
import { useActionState, useState } from "react";
import { saveStep3, type StepState } from "@/app/espace/campagnes/[slug]/actions";
import type { Billing, Company } from "@/lib/commande";
import { Feedback, eur, num } from "./common";

export function Step3Form({ slug, editable, companies, billings, total }: {
  slug: string; editable: boolean; companies: Company[]; billings: Billing[]; total: number;
}) {
  const [state, action, pending] = useActionState<StepState, FormData>(saveStep3.bind(null, slug), undefined);
  const [amounts, setAmounts] = useState<Record<number, string>>(() => {
    const init: Record<number, string> = {};
    if (billings.length) for (const b of billings) init[b.company_id] = String(b.amount);
    else if (companies.length === 1) init[companies[0].id] = total.toFixed(2);
    return init;
  });
  const sum = Math.round(companies.reduce((a, c) => a + num(amounts[c.id]), 0) * 100) / 100;
  const dis = !editable || pending;

  return (
    <form action={action} className="px-5 pb-6">
      <p className="mb-4 text-[16px]">Montant de la commande : <b>{eur(total)}</b> HT. Répartissez-le entre vos sociétés.</p>
      {total === 0 && <p className="mb-4 text-gray-600">Aucun montant à facturer.</p>}
      <table className="w-full max-w-[760px] text-[14px]">
        <thead className="bg-gray-50 text-left"><tr><th className="px-3 py-2">Société</th><th className="px-3 py-2 text-right">Montant HT</th></tr></thead>
        <tbody>
          {companies.map((c) => (
            <tr key={c.id} className="border-t border-gray-100">
              <td className="px-3 py-2">{c.name}{c.code ? <span className="text-gray-500"> – {c.code}</span> : null}</td>
              <td className="px-3 py-2 text-right">
                <input name={`b_${c.id}`} inputMode="decimal" className="input w-36 text-right" placeholder="0,00" disabled={dis}
                  value={amounts[c.id] ?? ""} onChange={(e) => setAmounts((a) => ({ ...a, [c.id]: e.target.value.replace(/[^\d.,]/g, "") }))} />
              </td>
            </tr>
          ))}
          <tr className="border-t-2 border-gray-300 font-semibold">
            <td className="px-3 py-2">Total réparti</td>
            <td className={`px-3 py-2 text-right ${Math.abs(sum - total) < 0.01 ? "text-teal" : "text-red"}`}>{eur(sum)} / {eur(total)}</td>
          </tr>
        </tbody>
      </table>
      {editable && total > 0 && companies.length > 1 && (
        <button type="button" className="mt-3 text-[13px] text-brand underline" disabled={dis}
          onClick={() => setAmounts({ [companies[0].id]: total.toFixed(2) })}>Tout facturer à {companies[0].name}</button>
      )}
      {editable && <div className="mt-4 text-right"><button className="btn-solid px-7 py-3" disabled={pending}>{pending ? "Enregistrement…" : "Enregistrer l'étape 3"}</button></div>}
      <Feedback state={state} next={`/espace/campagnes/${slug}/recapitulatif`} nextLabel="Voir le récapitulatif" />
    </form>
  );
}
