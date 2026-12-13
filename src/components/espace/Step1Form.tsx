"use client";
import { useActionState, useState } from "react";
import Link from "next/link";
import { saveStep1, type StepState } from "@/app/espace/campagnes/[slug]/actions";
import { lineAmount, roundPack, type Line, type Operation, type Quotas, type Repiquage, type Store } from "@/lib/commande-rules";
import { Modal } from "@/components/orig/Modal";
import { PackDetails } from "@/components/orig/PackDetails";
import { Feedback, num } from "./common";

type Cell = { no: boolean; rep: string; qs: string; zp: boolean; qo: string };

const img = (o: Operation) => (o.image ? `/visuels/${encodeURIComponent(o.image)}` : undefined);
/** Filtre Twig « capitalize » : première lettre en majuscule, le reste en minuscules. */
const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();

/** Étape 1 – Repiquages et quantités (order_pack/step1/step1_repiquage.html.twig). */
export function Step1Form(props: {
  slug: string; packName: string; editable: boolean; ops: Operation[]; stores: Store[]; repiquages: Repiquage[]; lines: Line[];
  cat: string | null; quotas: Quotas; withQo: boolean; noOrder: Record<number, boolean>;
}) {
  const { slug, packName, editable, ops, stores, repiquages, lines, cat, quotas, withQo } = props;
  const [state, action, pending] = useActionState<StepState, FormData>(saveStep1.bind(null, slug), undefined);
  const [details, setDetails] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const withZp = Object.keys(quotas.zp).length > 0;
  const withEng = Object.values(quotas.eng).some((v) => v > 0);
  const withAsg = Object.values(quotas.asg).some((v) => v > 0);
  const [cells, setCells] = useState<Record<string, Cell>>(() => {
    const init: Record<string, Cell> = {};
    for (const s of stores)
      for (const o of ops) {
        const l = lines.find((x) => x.store_id === s.id && x.operation_id === o.id);
        init[`${s.id}_${o.id}`] = {
          no: l?.no_order ?? false, rep: String(l?.repiquage_id ?? ""), zp: !!l?.qp,
          qs: cat === "d" ? String(quotas.asg[s.id] ?? 0) : l && !l.no_order && l.qs ? String(l.qs) : "",
          qo: l && !l.no_order && l.qo ? String(l.qo) : "",
        };
      }
    return init;
  });
  const set = (k: string, patch: Partial<Cell>) => setCells((c) => ({ ...c, [k]: { ...c[k], ...patch } }));

  // Comme l'original : les totaux affichés sont ceux saisis ; la fenêtre de validation montre les valeurs arrondies au colis.
  const raw = (s: Store, o: Operation) => {
    const c = cells[`${s.id}_${o.id}`];
    if (c.no) return [0, 0, 0];
    return [num(c.qs), c.zp ? quotas.zp[`${s.id}_${o.id}`] ?? 0 : 0, withQo ? num(c.qo) : 0];
  };
  const rounded = (s: Store, o: Operation) => raw(s, o).map((q) => roundPack(q, o));
  const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
  const opRounded = (o: Operation) => sum(stores.map((s) => sum(rounded(s, o))));
  const qty = (s: Store, o: Operation) => sum(raw(s, o));
  const cost = (s: Store, o: Operation, r = false) => { const [a, b, c] = r ? rounded(s, o) : raw(s, o); return lineAmount(o, a, b, c, opRounded(o)); };
  const opQty = (o: Operation) => sum(stores.map((s) => qty(s, o)));
  const opCost = (o: Operation, r = false) => sum(stores.map((s) => cost(s, o, r)));
  const storeBudget = (s: Store) => sum(ops.map((o) => cost(s, o)));
  const total = sum(ops.map((o) => opCost(o)));
  const dis = !editable || pending;

  return (
    <form action={action}>
      <Feedback state={state} />
      {stores.map((s) => {
        const eng = quotas.eng[s.id] ?? 0, asg = quotas.asg[s.id] ?? 0;
        const zpOps = ops.filter((o) => (quotas.zp[`${s.id}_${o.id}`] ?? 0) > 0);
        const simple = !withZp && (!withEng || eng <= 0) && (!withAsg || asg <= 0);
        return (
          <div className="pdv-wrapper mb-5" key={s.id}>
            <div className="campagne-details-etape1">
              <h4 className="pdv p-y-md">Point de vente : <b>{s.name}</b></h4>
              <div className="table-responsive p-x-md">
                <table className="table table-bordered table-hover table-sortable">
                  <thead>
                    <tr>
                      <th scope="col" className="align-middle">
                        {simple ? (
                          <div className="col-12 m-a-md text-center">
                            <button type="button" className="btn btn-primary mt-0 mb-5" onClick={() => setDetails(true)}>Détails de la campagne</button>
                          </div>
                        ) : (
                          <div className="row mb-5">
                            <div className="col-6 text-center">
                              <button type="button" className="btn btn-primary mt-0" onClick={() => setDetails(true)}>Détails de la campagne</button>
                            </div>
                            <div className="col-6 vertical-center text-center">
                              {withZp && (
                                <span>Votre <b>Zone Primaire</b> pour cette opération :
                                  {zpOps.map((o) => <span key={o.id}><br /><mark>{quotas.zp[`${s.id}_${o.id}`]} exemplaires</mark></span>)}
                                </span>
                              )}
                              {withEng && eng > 0 && <span>Suite à votre engagement, merci de choisir l’affectation de vos quantités obligatoires : <br /><mark>{eng} exemplaires</mark></span>}
                              {withAsg && asg > 0 && <span>Quantité allouée pour votre magasin : <br /><mark>{asg} exemplaires</mark></span>}
                            </div>
                          </div>
                        )}
                      </th>
                      {ops.map((o) => (
                        <th scope="col" className="operation-data text-center" key={o.id}>
                          {img(o) && <img className="img-responsive img-op" src={img(o)} alt={`Opération ${o.name}`} />}
                          <h4 className="mt-3">{o.name}</h4>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>Choix du repiquage</td>
                      {ops.map((o) => {
                        const k = `${s.id}_${o.id}`, c = cells[k];
                        return o.has_repiquage && !o.from_hq ? (
                          <td key={o.id} className="v-m text-center">
                            <select name={`rep_${k}`} value={c.rep} disabled={dis || c.no} onChange={(e) => set(k, { rep: e.target.value })} className="form-control step1-repiquage">
                              <option value="">Choisir un repiquage</option>
                              {repiquages.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                            </select>
                          </td>
                        ) : (
                          <td key={o.id} className="v-m text-center"> {o.has_repiquage && o.hq_repiquage ? o.hq_repiquage : "Neutre"} </td>
                        );
                      })}
                    </tr>
                    <tr>
                      <td><span>Nombre d&apos;exemplaires à livrer en <b>Magasin</b></span></td>
                      {ops.map((o) => {
                        const k = `${s.id}_${o.id}`, c = cells[k];
                        return (
                          <td key={o.id} className="exemplaires">
                            <input type="number" min={0} name={`qs_${k}`} value={c.qs} disabled={dis || c.no} readOnly={cat === "d"} placeholder="Saisir une quantité"
                              onChange={(e) => set(k, { qs: e.target.value.replace(/[^\d]/g, ""), no: false })} className="form-control" />
                          </td>
                        );
                      })}
                    </tr>
                    <tr hidden={!withZp}>
                      <td className="b-a"><span>Je souhaite distribuer la <b>Zone Primaire</b>: je coche la case =&gt;</span></td>
                      {ops.map((o) => {
                        const k = `${s.id}_${o.id}`, c = cells[k], zp = quotas.zp[k] ?? 0;
                        return (
                          <td key={o.id} className="exemplaires exemplaires-primaire">
                            {zp > 0 && (
                              <div className="input-group mb-3">
                                <div className="input-group-addon">
                                  <div className="input-group-text">
                                    <input type="checkbox" className="chk-primary-area" name={`zp_${k}`} checked={c.zp} disabled={dis || c.no}
                                      onChange={(e) => set(k, { zp: e.target.checked, no: false })} aria-label="Checkbox pour activer la quantité primaire" />
                                  </div>
                                </div>
                                <input type="number" readOnly className="form-control" value={c.zp ? zp : ""} />
                              </div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                    <tr hidden={!withQo}>
                      <td className="b-a"><span>Je souhaite rajouter une quantité supplémentaire en <b>Distribution</b></span></td>
                      {ops.map((o) => {
                        const k = `${s.id}_${o.id}`, c = cells[k];
                        return (
                          <td key={o.id} className="exemplaires exemplaires-complementaire">
                            {withQo && (
                              <input type="number" min={0} name={`qo_${k}`} value={c.qo} disabled={dis || c.no} placeholder="Saisir une quantité"
                                onChange={(e) => set(k, { qo: e.target.value.replace(/[^\d]/g, ""), no: false })} className="form-control" />
                            )}
                          </td>
                        );
                      })}
                    </tr>
                    <tr hidden={!props.noOrder[s.id]}>
                      <td>Je ne souhaite pas commander</td>
                      {ops.map((o) => {
                        const k = `${s.id}_${o.id}`, c = cells[k];
                        return (
                          <td key={o.id} className="text-center">
                            {props.noOrder[s.id] && (
                              <div className="form-check">
                                <input type="checkbox" name={`no_${k}`} checked={c.no} disabled={dis} className="no-order form-check-input" id={`no_${k}`}
                                  onChange={(e) => set(k, e.target.checked ? { no: true, qs: cat === "d" ? c.qs : "", qo: "", zp: false } : { no: false })} />
                                <label className="form-check-label" htmlFor={`no_${k}`} />
                              </div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                    <tr>
                      <td className="bleu"><b>TOTAL DES QUANTITÉS COMMANDÉES</b></td>
                      {ops.map((o) => <td key={o.id}><b>{qty(s, o) > 0 && <>{qty(s, o)} exemplaires</>}</b></td>)}
                    </tr>
                    <tr>
                      <td className="bleu"><b>COÛT TOTAL HT</b></td>
                      {ops.map((o) => <td key={o.id}><b>{qty(s, o) > 0 && <>{cost(s, o).toFixed(2)}&nbsp;€</>}</b></td>)}
                    </tr>
                  </tbody>
                </table>
              </div>
              <div className="p-x-md text-right m-t-md">
                <div className="p-y-lg budget-global bleu">
                  <b>BUDGET {capitalize(s.name)} : {storeBudget(s).toFixed(2)}&nbsp;€</b>
                </div>
              </div>
            </div>
          </div>
        );
      })}

      <div className="pdv-wrapper pdv-recap mb-5">
        <div className="campagne-details-etape1">
          <h4 className="pdv recapitulatif p-y-md">Récapitulatif des points de vente ({stores.map((s) => `${s.name} `).join("")})</h4>
          <div className="table-responsive p-x-md">
            <table className="table table-bordered table-hover table-sortable">
              <thead>
                <tr>
                  <th scope="col" />
                  {ops.map((o) => (
                    <th scope="col" key={o.id}>
                      {img(o) && <img className="img-responsive img-op" src={img(o)} alt={`Opération ${o.name}`} />}
                      <h4 className="mt-3"> {o.name}</h4>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="bleu"><b>TOTAL DES QUANTITÉS COMMANDÉES</b> (pour l&apos;ensemble de mes points de vente)</td>
                  {ops.map((o) => <td key={o.id}><b>{opQty(o) > 0 && <>{opQty(o)} exemplaires</>}</b></td>)}
                </tr>
                <tr>
                  <td className="bleu"><b>COÛT TOTAL HT</b> (pour l&apos;ensemble de mes points de vente)</td>
                  {ops.map((o) => <td key={o.id}><b>{opCost(o).toFixed(2)}&nbsp;€</b></td>)}
                </tr>
              </tbody>
            </table>
          </div>
          <div className="p-x-md text-right m-t-md">
            <div className="p-y-lg budget-global bleu">
              <b>BUDGET GLOBAL :&nbsp; {total.toFixed(2)}&nbsp;€</b>
            </div>
          </div>
        </div>
      </div>

      {editable && (
        <div className="col-12 text-center m-t-md actions">
          <Link className="btn btn-rouge-bordure" href="/espace/campagnes">Annuler</Link>{" "}
          <button type="submit" name="intent" value="draft" className="btn btn-vert" disabled={pending}>Sauvegarder et reprendre plus tard</button>{" "}
          <a className="btn btn-vert orderPack-step1-validate" role="button" onClick={() => setConfirm(true)}>Valider mes quantités et repiquages</a>
        </div>
      )}

      <Modal open={confirm} onClose={() => setConfirm(false)} title="ÉTAPE 1"
        footer={<button type="submit" name="intent" value="validate" className="btn btn-vert" disabled={pending} onClick={() => setTimeout(() => setConfirm(false))}>Je confirme</button>}>
        <p>Vous êtes sur le point de valider vos choix de <b>Repiquages</b> et de <b>Quantités</b> de catalogues pour la Campagne {packName} et il ne sera plus possible de les modifier par la suite.</p>
        <br />
        <div className="note bleu">
          <i className="fa fa-info-circle" aria-hidden="true" /> Rappel : votre commande sera automatiquement arrondie au paquet supérieur si nécessaire et le budget peut s&apos;en trouver légèrement modifié.
          <ul>
            {ops.map((o) => <li key={o.id}>Total Quantités Commandées {o.name} = {opRounded(o)} exemplaires / Budget = {opCost(o, true).toFixed(2)}&nbsp;€</li>)}
          </ul>
        </div>
        <p className="note">En cas d&apos;erreur, notre support est joignable par téléphone au <b>06 20 833 833</b> ou par mail (<a href="mailto:support@maxxilog.fr">support@maxxilog.fr</a>) du lundi au vendredi de 9h à 18h.</p>
      </Modal>

      <Modal open={details} onClose={() => setDetails(false)} title="Détails des opérations concernées par la campagne" titleClass="" size="modal-lg" contentClass="">
        <PackDetails ops={ops} />
      </Modal>
    </form>
  );
}
