"use client";
import Link from "next/link";
import type { StepState } from "@/app/espace/campagnes/[slug]/actions";

export const num = (v: string | number | undefined | null) => Number(String(v ?? "").replace(/\s/g, "").replace(",", ".")) || 0;
export const eur = (n: number, digits = 2) =>
  n.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: digits }).replace(/ | /g, " ") + " €";

export function Feedback({ state }: { state: StepState }) {
  if (!state) return null;
  const errors = state.errors ?? (state.error ? [state.error] : []);
  return (
    <div role="status" className="mt-4">
      {errors.length > 0 && (
        <ul className="space-y-1 bg-red/10 px-4 py-3 text-[14px] text-red">{errors.map((e) => <li key={e}>{e}</li>)}</ul>
      )}
      {state.ok && (
        <p className="flex flex-wrap items-center gap-4 bg-teal/10 px-4 py-3 text-[14px] text-[#16775f]">
          {state.ok}
          {state.next && <Link href={state.next} className="font-semibold underline">{state.nextLabel} →</Link>}
        </p>
      )}
    </div>
  );
}
