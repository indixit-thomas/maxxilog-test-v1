"use client";
import { useActionState, useState } from "react";
import Link from "next/link";
import { Modal } from "@/components/orig/Modal";
import { saveStep2, type StepState } from "@/app/espace/campagnes/[slug]/actions";
import type { Delivery, Line, Operation, Store } from "@/lib/commande-rules";
import { Feedback } from "./common";

type Choice = { id: number; name: string; city: string | null };
const BANDS = [
  { type: 1, title: "LIVRAISONS EN MAGASIN", cls: "bg-jaune", qty: (l: Line) => l.qs, placeholder: "Définissez vos lieux de livraison pour vos exemplaires MAGASIN" },
  { type: 2, title: "DISTRIBUTION ZONE PRIMAIRE", cls: "bg-bleufonce", qty: (l: Line) => l.qp, placeholder: "Définissez vos lieux de livraison pour vos exemplaires ZONE PRIMAIRE" },
  { type: 3, title: "DISTRIBUTION ZONE COMPLÉMENTAIRE OU TOTALE", cls: "bg-bleuclair", qty: (l: Line) => l.qo, placeholder: "Définissez vos lieux de livraison pour vos exemplaires ZONE COMPLÉMENTAIRE OU TOTALE" },
] as const;

/** Étape 2 – Livraison et distribution (order_pack/step2/step2_delivery.html.twig). */
export function Step2Form({ slug, packName, editable, ops, stores, lines, deliveries, choices, withQo }: {
  slug: string; packName: string; withQo: boolean; editable: boolean; ops: Operation[]; stores: Store[]; lines: Line[]; deliveries: Delivery[];
  choices: Record<1 | 2 | 3, Choice[]>;
}) {
  const [state, action, pending] = useActionState<StepState, FormData>(saveStep2.bind(null, slug), undefined);
  const [confirm, setConfirm] = useState(false);
  const active = lines.filter((l) => !l.no_order);
  const img = (o: Operation) => (o.image ? `/visuels/${encodeURIComponent(o.image)}` : undefined);

  return (
    <form action={action}>
      <Feedback state={state} />
      <div className="pdv-wrapper mb-5">
        <div className="campagne-details-etape2">
          <div className="table-responsive p-x-md">
            <table className="table table-bordered table-hover table-sortable">
              <thead>
                <tr>
                  {ops.map((o) => (
                    <th scope="col" key={o.id}>
                      {img(o) && <img className="img-responsive img-op" src={img(o)} alt={`Opération ${o.name}`} />}
                      <h4 className="mt-3">{o.name}</h4>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {BANDS.map((b) => {
                  // comme l'original : magasin toujours, zone primaire si des quantités existent, zone complémentaire si la campagne la propose
                  const shown = b.type === 1 || (b.type === 2 ? active.some((l) => l.qp > 0) : withQo);
                  return [
                    <tr key={`h${b.type}`} hidden={!shown}>{ops.map((o) => <td key={o.id} className={b.cls}><b>{b.title}</b></td>)}</tr>,
                    ...stores.map((s) => (
                      <tr key={`${b.type}_${s.id}`} hidden={!shown}>
                        {ops.map((o) => {
                          const l = active.find((x) => x.store_id === s.id && x.operation_id === o.id);
                          const qty = l ? b.qty(l) : 0;
                          const list = choices[b.type];
                          const saved = l && deliveries.find((d) => d.opo_id === l.opo_id && d.type === b.type)?.delivery_point_id;
                          return (
                            <td key={o.id}>{s.name}
                              <br />
                              {l && qty > 0 ? (
                                <select name={`d${b.type}_${l.opo_id}`} required disabled={!editable || pending} className="form-control"
                                  defaultValue={String(saved ?? (list.length === 1 ? list[0].id : ""))}>
                                  <option value="">{b.placeholder}</option>
                                  {list.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                                </select>
                              ) : (
                                <select disabled className="form-control"><option /></select>
                              )}
                              <br />
                              <div className="row">
                                <div className="col-6"><input type="number" disabled className="form-control" value={qty} readOnly /></div>
                                <div className="col-6" style={{ paddingTop: "1%" }}><p>Exemplaires</p></div>
                              </div>
                            </td>
                          );
                        })}
                      </tr>
                    )),
                  ];
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {editable && (
        <div className="col-12 text-center m-t-md actions">
          <Link className="btn btn-rouge-bordure" href="/espace/campagnes">Annuler</Link>{" "}
          <a className="btn btn-vert orderPack-step2-validate" role="button" onClick={() => setConfirm(true)}>Valider mes choix de livraison et de distribution</a>
        </div>
      )}
      <Modal open={confirm} onClose={() => setConfirm(false)} title="ÉTAPE 2"
        footer={<button type="submit" className="btn btn-vert" disabled={pending} onClick={() => setTimeout(() => setConfirm(false))}>Je confirme</button>}>
        <p>Vous êtes sur le point de valider vos choix de <b>Lieux de Livraisons</b> pour la Campagne {packName} et il ne sera plus possible de les modifier par la suite.</p><br />
        <p className="note">En cas d&apos;erreur, notre support est joignable par téléphone au <b>06 20 833 833</b> ou par mail (<a href="mailto:support@maxxilog.fr">support@maxxilog.fr</a>) du lundi au vendredi de 9h à 18h.</p>
      </Modal>
    </form>
  );
}
