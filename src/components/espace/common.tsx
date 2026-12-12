"use client";
import Link from "next/link";
import type { StepState } from "@/app/espace/campagnes/[slug]/actions";

export const num = (v: string | number | undefined | null) => Number(String(v ?? "").replace(/\s/g, "").replace(",", ".")) || 0;
export const eur = (n: number, digits = 2) =>
  n.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: digits }).replace(/ | /g, " ") + " €";

export function Feedback({ state, next, nextLabel }: { state: StepState; next?: string; nextLabel?: string }) {
  if (!state) return null;
  return (
    <div role="status" className="mt-4">
      {state.error && <p className="bg-red/10 px-4 py-3 text-[14px] text-red">{state.error}</p>}
      {state.ok && (
        <p className="flex flex-wrap items-center gap-4 bg-teal/10 px-4 py-3 text-[14px] text-[#16775f]">
          {state.ok}
          {next && <Link href={next} className="font-semibold underline">{nextLabel} →</Link>}
        </p>
      )}
      {state.notes?.map((n) => <p key={n} className="mt-1 text-[13px] text-amber-800">{n}</p>)}
    </div>
  );
}
