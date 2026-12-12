"use client";
import { useActionState } from "react";
import { validateOrder, type StepState } from "@/app/espace/campagnes/[slug]/actions";
import { Feedback } from "./common";

export function ValidateButton({ slug, ready }: { slug: string; ready: boolean }) {
  const [state, action, pending] = useActionState<StepState>(validateOrder.bind(null, slug), undefined);
  return (
    <form action={action}>
      {!ready && <p className="mb-2 text-[13px] text-amber-800">Terminez les étapes 1, 2 et 3 pour pouvoir valider.</p>}
      <button className="btn-solid px-8 py-3" disabled={!ready || pending}>{pending ? "Validation…" : "Valider ma commande"}</button>
      <Feedback state={state} />
    </form>
  );
}
