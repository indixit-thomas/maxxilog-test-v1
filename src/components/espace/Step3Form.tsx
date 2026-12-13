"use client";
import { useActionState, useState } from "react";
import { saveStep3, type StepState } from "@/app/espace/campagnes/[slug]/actions";
import type { Billing } from "@/lib/commande-rules";
import { Feedback, eur, num } from "./common";

export function Step3Form({ slug, editable, companies, billings, defaults, total }: {
  slug: string; editable: boolean; companies: { id: number; name: string }[]; billings: Billing[]; defaults: Billing[]; total: number;
}) {
  const [state, action, pending] = useActionState<StepState, FormData>(saveStep3.bind(null, slug), undefined);
  const [amounts, setAmounts] = useState<Record<number, string>>(() =>
    Object.fromEntries(companies.map((c) => [c.id, String((billings.length ? billings : defaults).find((b) => b.company_id === c.id)?.amount ?? 0)])));
  const sum = Math.round(companies.reduce((a, c) => a + num(amounts[c.id]), 0) * 100) / 100;

  return (
    <form action={action} className="px-5 pb-6">
      <table className="w-full max-w-[760px] text-[14px]">
        <tbody>
          {companies.map((c, i) => (
            <tr key={c.id} className="border-t border-gray-100">
              <td className="px-3 py-2">Société {i + 1} : {c.name}</td>
              <td className="px-3 py-2 text-right">
                <input name={`b_${c.id}`} inputMode="decimal" className="input w-36 text-right" disabled={!editable || pending}
                  value={amounts[c.id] ?? ""} onChange={(e) => setAmounts((a) => ({ ...a, [c.id]: e.target.value.replace(/[^\d.,]/g, "") }))} />
              </td>
            </tr>
          ))}
          <tr className="border-t-2 border-gray-300 font-semibold">
            <td className="px-3 py-2">BUDGET GLOBAL</td>
            <td className={`px-3 py-2 text-right ${Math.abs(sum - total) < 0.01 ? "text-teal" : "text-red"}`}>{eur(sum)} / {eur(total)}</td>
          </tr>
        </tbody>
      </table>
      {editable && <div className="mt-4 text-right"><button className="btn-solid px-7 py-3" disabled={pending}>{pending ? "Enregistrement…" : "Valider ma facturation"}</button></div>}
      <Feedback state={state} />
    </form>
  );
}
