"use client";
import { useActionState, useState } from "react";
import { saveStep4, saveStep4Plan, type StepState } from "@/app/espace/campagnes/[slug]/actions";
import { deliveryAmount, type Cadence, type Quotes } from "@/lib/commande-rules";
import Link from "next/link";
import { Modal } from "@/components/orig/Modal";
import { Feedback, num } from "./common";

export type Step4Store = { opo_id: number; store_id: number; name: string; qty: number; pallets: number };

/** 4a : points de vente qui veulent la livraison cadencée (écran « Livraison cadencée » de l'outil d'origine). */
export function Step4Choose({ slug, editable, opName, stores, cadences }: {
  slug: string; editable: boolean; opName: string; stores: Step4Store[]; cadences: Cadence[];
}) {
  const [state, action, pending] = useActionState<StepState, FormData>(saveStep4.bind(null, slug), undefined);
  return (
    <form action={action}>
      <Feedback state={state} />
      <h3><b><i className="fa fa-chevron-right" aria-hidden="true" /> Souhaitez-vous bénéficier d&apos;une livraison cadencée en magasin (en plusieurs fois) pour l&apos;opération Catalogue {opName} ?</b></h3>
      <p>Il s&apos;agit d&apos;une option payante qui vous sera facturée directement par notre prestataire Maxxilog.</p>
      <p>- Si vous ne souhaitez pas bénéficier de ce service, cliquez sur le bouton &quot;Refuser et terminer&quot;.</p>
      <p>- Si vous souhaitez en bénéficier, faites votre choix de points de vente concernés dans le tableau ci-dessous :</p>
      <div className="table-responsive p-y-md">
        <table className="table table-bordered table-hover table-sortable">
          <tbody>
            <tr>
              <td className="bg-jaune"><b>Point de vente</b></td>
              <td className="bg-jaune"><b>Quantités commandées</b></td>
              <td className="bg-jaune"><b>Livraison cadencée ?</b></td>
            </tr>
            {stores.map((s) => (
              <tr key={s.opo_id}>
                <td>{s.name}</td>
                <td>{s.qty} exemplaires</td>
                <td>
                  <input type="checkbox" name={`act_${s.opo_id}`} disabled={!editable || pending} aria-label={`Livraison cadencée pour ${s.name}`}
                    defaultChecked={cadences.some((c) => c.opo_id === s.opo_id && c.active)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {editable && (
        <div className="col-12 text-center m-t-md actions">
          <button name="intent" value="refuse" className="btn btn-rouge-bordure" disabled={pending}>Refuser et terminer</button>{" "}
          <button name="intent" value="choose" className="btn btn-vert" disabled={pending}>Valider et continuer</button>
        </div>
      )}
    </form>
  );
}

/** 4b : semaines et palettes par point de vente, avec le devis transport calculé au fur et à mesure. */
export function Step4Plan({ slug, editable, stores, weeks, quotes, cadences }: {
  slug: string; editable: boolean; stores: Step4Store[]; weeks: { week: number; label: string }[]; quotes: Quotes; cadences: Cadence[];
}) {
  const [state, action, pending] = useActionState<StepState, FormData>(saveStep4Plan.bind(null, slug), undefined);
  const [confirm, setConfirm] = useState(false);
  const firstWeek = weeks[0]?.week ?? 0;
  const init = () => Object.fromEntries(stores.flatMap((s) => {
    const rows = cadences.find((c) => c.opo_id === s.opo_id)?.rows ?? [];
    return weeks.map((_, i) => [`${s.opo_id}_${i}`, { w: String(rows[i]?.week ?? ""), n: String(rows[i]?.quantity ?? "") }]);
  }));
  const [v, setV] = useState<Record<string, { w: string; n: string }>>(init);
  const set = (k: string, patch: Partial<{ w: string; n: string }>) => setV((x) => ({ ...x, [k]: { ...x[k], ...patch } }));
  const amount = (s: Step4Store, i: number) => {
    const r = v[`${s.opo_id}_${i}`];
    return r?.w ? deliveryAmount(quotes[s.store_id], num(r.n), Number(r.w), firstWeek) : 0;
  };

  return (
    <form action={action}>
      <Feedback state={state} />
      <div className="pdv-wrapper mb-5">
        {stores.map((s) => {
          const total = weeks.reduce((a, _, i) => a + num(v[`${s.opo_id}_${i}`]?.n), 0);
          return (
            <div className="campagne-details-etape1" key={s.opo_id}>
              <h4 className="pdv p-y-md">Point de vente : {s.name}</h4>
              <div className="quantite-transport bleu"><b><i className="fa fa-chevron-right" aria-hidden="true" /> Quantité initiale : {s.qty} exemplaires</b> soit <b>{s.pallets} palettes</b></div>
              <div className="table-responsive p-x-md">
                <table className="table table-bordered table-hover table-sortable">
                  <thead>
                    <tr>
                      <th scope="col">Période de livraison en magasin</th>
                      <th scope="col">Nombre de palette(s) à livrer</th>
                      <th scope="col">Montant</th>
                    </tr>
                  </thead>
                  <tbody>
                    {weeks.map((_, i) => {
                      const k = `${s.opo_id}_${i}`;
                      return (
                        <tr key={k}>
                          <td>
                            <select name={`w_${k}`} className="form-control week-selector" disabled={!editable || pending} value={v[k]?.w ?? ""}
                              aria-label={`Semaine de la livraison ${i + 1} pour ${s.name}`}
                              onChange={(e) => set(k, e.target.value ? { w: e.target.value } : { w: "", n: "" })}>
                              <option value="">Choisir une semaine</option>
                              {weeks.map((w) => <option key={w.week} value={w.week}>{w.label}</option>)}
                            </select>
                          </td>
                          <td>
                            <div className="row">
                              <div className="col-8">
                                <input name={`n_${k}`} type="number" min={0} className="form-control" disabled={!editable || pending || !v[k]?.w}
                                  aria-label={`Palettes de la livraison ${i + 1} pour ${s.name}`}
                                  value={v[k]?.n ?? ""} onChange={(e) => set(k, { n: e.target.value.replace(/\D/g, "") })} />
                              </div>
                              <div className="col-4" style={{ marginTop: "1%" }}>palette(s)</div>
                            </div>
                          </td>
                          <td><p>{v[k]?.n ? amount(s, i) : ""}&nbsp;€</p></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="note rouge p-x-md">{total !== s.pallets && total > 0 ? `La quantité de palettes saisie est incorrecte (${total} / ${s.pallets}).` : ""}</div>
              <div className="p-x-md text-right m-t-md">
                <div className="p-y-lg budget-global bleu"><b>DEVIS POUR CE POINT DE VENTE : {weeks.reduce((a, _, i) => a + amount(s, i), 0)}&nbsp;€</b></div>
              </div>
            </div>
          );
        })}
      </div>
      {editable && (
        <div className="col-12 text-center m-t-md actions">
          <Link className="btn btn-rouge-bordure" href="/espace/campagnes">Annuler</Link>{" "}
          <a className="btn btn-vert orderPack-step4-validate" role="button" onClick={() => setConfirm(true)}>Valider ce devis</a>
        </div>
      )}
      <Modal open={confirm} onClose={() => setConfirm(false)} title="ÉTAPE 4"
        footer={<button type="submit" className="btn btn-vert" disabled={pending} onClick={() => setTimeout(() => setConfirm(false))}>Je confirme</button>}>
        <p>Vous venez de valider une demande de <b>devis de transport</b>. Vous allez recevoir sous 24h un bon de commande par mail à retourner avec votre accord pour confirmer définitivement votre choix&nbsp;!</p><br />
        <p className="note">En cas d&apos;erreur, notre support est joignable par téléphone au <b>06 20 833 833</b> ou par mail (<a href="mailto:support@maxxilog.fr">support@maxxilog.fr</a>) du lundi au vendredi de 9h à 18h.</p>
      </Modal>
    </form>
  );
}
