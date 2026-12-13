"use client";
import { useActionState, useState } from "react";
import Link from "next/link";
import { saveStep3, type StepState } from "@/app/espace/campagnes/[slug]/actions";
import type { Billing } from "@/lib/commande-rules";
import { Modal } from "@/components/orig/Modal";
import { Feedback, eur } from "./common";

/** Étape 3 – Facturation (order_pack/step3/step3_billing.html.twig). */
export function Step3Form({ slug, packName, editable, companies, billings, defaults, total }: {
  slug: string; packName: string; editable: boolean; companies: { id: number; name: string }[]; billings: Billing[]; defaults: Billing[]; total: number;
}) {
  const [state, action, pending] = useActionState<StepState, FormData>(saveStep3.bind(null, slug), undefined);
  const [confirm, setConfirm] = useState(false);
  const [amounts, setAmounts] = useState<Record<number, string>>(() =>
    Object.fromEntries(companies.map((c) => [c.id, String((billings.length ? billings : defaults).find((b) => b.company_id === c.id)?.amount ?? 0)])));

  return (
    <>
      <p>Chère Adhérente, cher Adhérent !</p>
      <p>Vous trouverez ci-après la répartition de votre facturation par SOCIÉTÉS.</p>
      <p>Si vous le souhaitez, vous pouvez moduler la répartition proposée.</p>
      <p>Toutefois, la somme des montants de chaque société doit être égale au Budget GLOBAL indiqué en bas à droite</p>
      <form action={action}>
      <Feedback state={state} />
        <div className="table-responsive">
          <table className="table">
            <thead>
              <tr>
                <th scope="col" />
                {companies.map((c, i) => <th scope="col" key={c.id}><h4 className="mt-3">Société {i + 1} : <b>{c.name}</b></h4></th>)}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="bleu"><b>Répartition de la facturation</b></td>
                {companies.map((c) => (
                  <td key={c.id}>
                    <input name={`b_${c.id}`} inputMode="decimal" className="form-control" disabled={!editable || pending}
                      value={amounts[c.id] ?? ""} onChange={(e) => setAmounts((a) => ({ ...a, [c.id]: e.target.value.replace(/[^\d.,]/g, "") }))} />
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
        <div className="col-12 text-right m-t-md">
          <div className="p-y-md budget-global bleu"><b>BUDGET GLOBAL : <span id="global-amount">{eur(total)}</span></b></div>
        </div>

        {editable && (
          <div className="col-12 text-center m-t-md actions">
            <Link className="btn btn-rouge-bordure" href="/espace/campagnes">Annuler</Link>{" "}
            <a className="btn btn-vert orderPack-step3-validate" role="button" onClick={() => setConfirm(true)}>Valider et continuer</a>
          </div>
        )}
        <Modal open={confirm} onClose={() => setConfirm(false)} title="ÉTAPE 3"
          footer={<button type="submit" className="btn btn-vert" disabled={pending} onClick={() => setTimeout(() => setConfirm(false))}>Je confirme</button>}>
          <p>Vous êtes sur le point de valider votre répartition de <b>Facturation Catalogues</b> pour la Campagne {packName} et il ne sera plus possible de modifier par la suite.</p><br />
          <p className="note">En cas d&apos;erreur, notre support est joignable par téléphone au <b>06 20 833 833</b> ou par mail (<a href="mailto:support@maxxilog.fr">support@maxxilog.fr</a>) du lundi au vendredi de 9h à 18h.</p>
        </Modal>
      </form>
    </>
  );
}
