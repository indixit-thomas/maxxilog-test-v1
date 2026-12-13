"use client";
import { useActionState } from "react";
import { saveStep5, type StepState } from "@/app/espace/campagnes/[slug]/actions";
import { Feedback } from "./common";

/** Étape 5 « Options » (order_pack/step5/step5_options_contact.html.twig) : souhait d'être contacté par le Service Carte Magique. */
export function Step5Form({ slug, packName, editable, contact }: { slug: string; packName: string; editable: boolean; contact: boolean | null }) {
  const [state, action, pending] = useActionState<StepState, FormData>(saveStep5.bind(null, slug), undefined);
  return (
    <form action={action}>
      <Feedback state={state} />
      <div className="box p-a-lg">
        <h3>Préférences des Options Carte Magique pour votre Commande {packName}</h3>
        <div className="row row-sm">
          <div className="col">
            <fieldset id="orderContactIsContactRequiredDiv" disabled={!editable || pending}>
              <label>Je souhaite être contacté prochainement par le Service Carte Magique pour participer à une campagne email, sms, ... sur cette Opération</label>
              <div className="md-switch">
                <input type="radio" id="contact_1" name="contact" required defaultChecked={contact === true} className="form-check-input has-value" value="1" />
                <i className="green" />
                <label htmlFor="contact_1">Oui</label>
              </div>
              <div className="md-switch">
                <input type="radio" id="contact_0" name="contact" required defaultChecked={contact !== true} className="form-check-input has-value" value="0" />
                <i className="orange" />
                <label htmlFor="contact_0">Non</label>
              </div>
            </fieldset>
          </div>
        </div>
      </div>
      {editable && (
        <div className="text-center m-t-md actions">
          <button type="submit" className="btn danger p-x-md" disabled={pending}>Valider et Passer à l&apos;étape suivante</button>
        </div>
      )}
    </form>
  );
}
