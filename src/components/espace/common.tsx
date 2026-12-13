"use client";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { Alert } from "@/components/orig/Flash";
import type { StepState } from "@/app/espace/campagnes/[slug]/actions";

export const num = (v: string | number | undefined | null) => Number(String(v ?? "").replace(/\s/g, "").replace(",", ".")) || 0;
export const eur = (n: number, digits = 2) =>
  n.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: digits }).replace(/ | /g, " ") + " €";

/** Erreurs et confirmations d'une action, au format des messages flash de l'original ; la page remonte pour les montrer. */
export function Feedback({ state }: { state: StepState }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { if (state) ref.current?.scrollIntoView({ behavior: "smooth", block: "center" }); }, [state]);
  if (!state) return null;
  const errors = state.errors ?? (state.error ? [state.error] : []);
  return (
    <div role="status" ref={ref} className="error-list">
      {errors.map((e) => <Alert key={e} kind="danger">{e}</Alert>)}
      {state.ok && (
        <Alert kind="success">
          {state.ok}
          {state.next && <> <Link href={state.next} className="alert-link">{state.nextLabel} →</Link></>}
        </Alert>
      )}
    </div>
  );
}
