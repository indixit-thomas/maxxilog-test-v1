"use client";
import { useActionState } from "react";
import { saveStep5, type StepState } from "@/app/espace/campagnes/[slug]/actions";
import { Feedback } from "./common";

/** Étape 5 « Options » de l'outil d'origine : souhait d'être contacté par le Service Carte Magique. */
export function Step5Form({ slug, packName, editable, contact }: { slug: string; packName: string; editable: boolean; contact: boolean | null }) {
  const [state, action, pending] = useActionState<StepState, FormData>(saveStep5.bind(null, slug), undefined);
  return (
    <form action={action} className="px-5 pb-6 text-[14px]">
      <h2 className="mb-1 text-[18px] font-semibold text-brand">Renseigner vos Options Carte Magique</h2>
      <h3 className="mb-4 text-[15px] text-gray-700">Préférences des Options Carte Magique pour votre Commande {packName}</h3>
      <fieldset disabled={!editable || pending}>
        <legend className="mb-3 font-semibold">
          Je souhaite être contacté prochainement par le Service Carte Magique pour participer à une campagne email, sms, ... sur cette Opération
        </legend>
        <label className="mr-8 inline-flex items-center gap-2"><input type="radio" name="contact" value="1" defaultChecked={contact === true} /> Oui</label>
        <label className="inline-flex items-center gap-2"><input type="radio" name="contact" value="0" defaultChecked={contact !== true} /> Non</label>
      </fieldset>
      {editable && <div className="mt-6 text-right"><button className="btn-solid px-7 py-3" disabled={pending}>{pending ? "Enregistrement…" : "Valider et Passer à l'étape suivante"}</button></div>}
      <Feedback state={state} />
    </form>
  );
}
