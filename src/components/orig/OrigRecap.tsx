import Link from "next/link";
import type { Cadence, Line, Operation, Order, Store } from "@/lib/commande-rules";

/** number_format(2, ',', ' ') de Twig */
const nf = (n: number) => n.toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, " ");
const img = (o: Operation) => (o.image ? `/visuels/${encodeURIComponent(o.image)}` : undefined);
const pal = (n: number) => `${n} palette${n > 1 ? "s" : ""}`;

function OpHead({ o, cols, sub }: { o: Operation; cols: number; sub: string }) {
  return (
    <thead>
      <tr>
        <th colSpan={cols}>
          {img(o) && <img className="img-responsive img-op" src={img(o)} alt={`Opération ${o.name}`} />}
          <h4 className="operation mt-3"><b>Opération {o.name}</b></h4><span className="ml-3">{sub}</span>
        </th>
      </tr>
    </thead>
  );
}

/** Récapitulatif de la campagne (order_pack/step6/step6_order_summary.html.twig et ses sections). */
export function OrigRecap({ ops, stores, order, cadences, weekLabel, has4, has5, pdfHref }: {
  ops: Operation[]; stores: Store[]; order: Order; cadences: Cadence[]; weekLabel: Record<number, string>;
  has4: boolean; has5: boolean; pdfHref: string;
}) {
  const line = (s: Store, o: Operation): Line | undefined => order.lines.find((l) => l.store_id === s.id && l.operation_id === o.id && !l.no_order);
  const cad = (s: Store, o: Operation) => cadences.find((c) => c.store_id === s.id && order.lines.some((l) => l.opo_id === c.opo_id && l.operation_id === o.id));
  const cadAmount = (s: Store, o: Operation) => (cad(s, o)?.rows ?? []).reduce((a, r) => a + r.amount, 0);
  const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
  const cadOps = ops.filter((o) => o.has_cadenced && stores.some((s) => (cad(s, o)?.rows.length ?? 0) > 0));

  return (
    <>
      <div className="pdv-wrapper mb-5">
        <div className="campagne-details-etape1">
          <h4 className="pdv p-y-md">Catalogues : quantités, lieux de livraison et budget</h4>
          <div className="table-responsive p-a-md">
            {ops.map((o) => {
              const q = (s: Store) => { const l = line(s, o); return { qs: l?.qs ?? 0, qp: l?.qp ?? 0, qo: l?.qo ?? 0, price: l?.price ?? 0 }; };
              const rows: [string, (s: Store) => number, boolean][] = [
                ["QUANTITÉ MAG", (s) => q(s).qs, true],
                ["QUANTITÉ DISTRI ZP", (s) => q(s).qp, o.has_primary],
                [`QUANTITÉ DISTRI ${o.has_primary ? "COMPLÉMENTAIRE" : ""}`, (s) => q(s).qo, o.has_complementary],
                ["TOTAL DISTRI", (s) => q(s).qp + q(s).qo, true],
                ["TOTAL QUANTITÉ", (s) => q(s).qs + q(s).qp + q(s).qo, true],
              ];
              return (
                <div key={o.id}>
                  <table className="table table-bordered table-hover table-sortable mb-5">
                    <OpHead o={o} cols={stores.length + 2} sub="Catalogues : quantités, lieux de livraison et budget" />
                    <tbody>
                      <tr><td><b>POINT DE VENTE</b></td>{stores.map((s) => <td key={s.id}><b>{s.name}</b></td>)}<td className="bleu"><b>Total</b></td></tr>
                      {rows.filter((r) => r[2]).map(([label, f]) => (
                        <tr key={label}><td><b>{label}</b></td>{stores.map((s) => <td key={s.id}>{f(s)}&nbsp;ex.</td>)}<td className="bleu">{sum(stores.map(f))}&nbsp;ex.</td></tr>
                      ))}
                      <tr className="bleu">
                        <td><b>BUDGET CATALOGUE</b></td>
                        {stores.map((s) => <td key={s.id} className="bleu">{nf(q(s).price)}&nbsp;€</td>)}
                        <td className="bleu">{nf(sum(stores.map((s) => q(s).price)))}&nbsp;€</td>
                      </tr>
                    </tbody>
                  </table>
                  <hr />
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {has4 && (
        <div className="pdv-wrapper mb-5">
          <div className="campagne-details-etape1">
            <h4 className="pdv p-y-md">Cadences de livraison</h4>
            <div className="table-responsive p-a-md">
              {!cadOps.length ? <span><b>Aucune livraison cadencée demandée pour cette campagne.</b></span> : cadOps.map((o) => {
                const nbRows = Math.max(...stores.map((s) => cad(s, o)?.rows.length ?? 0));
                const palTot = (s: Store) => sum((cad(s, o)?.rows ?? []).map((r) => r.quantity));
                return (
                  <div key={o.id}>
                    <table className="table table-bordered table-hover table-sortable mb-5">
                      <OpHead o={o} cols={stores.length + 2} sub="Cadences de livraison" />
                      <tbody>
                        <tr><td><b>POINT DE VENTE</b></td>{stores.map((s) => <td key={s.id}><b>{s.name}</b></td>)}<td className="bleu"><b>Total</b></td></tr>
                        <tr><td><b>Palettes totales à livrer</b></td>{stores.map((s) => <td key={s.id}>{palTot(s) ? pal(palTot(s)) : ""}</td>)}<td className="bleu">{pal(sum(stores.map(palTot)))}</td></tr>
                        {Array.from({ length: nbRows }, (_, i) => {
                          const r = (s: Store) => cad(s, o)?.rows[i];
                          return [
                            <tr className="bg-gris" key={`w${i}`}><td><b>LIVRAISON {i + 1}</b></td>{stores.map((s) => <td key={s.id}>{r(s) ? weekLabel[r(s)!.week] ?? `Semaine ${r(s)!.week}` : ""}</td>)}<td className="bleu" /></tr>,
                            <tr key={`p${i}`}><td><b>Nbr palettes</b></td>{stores.map((s) => <td key={s.id}>{r(s) ? pal(r(s)!.quantity) : ""}</td>)}<td className="bleu">{pal(sum(stores.map((s) => r(s)?.quantity ?? 0)))}</td></tr>,
                            <tr key={`a${i}`}><td><b>Budget</b></td>{stores.map((s) => <td key={s.id}>{r(s) ? <>{r(s)!.amount}&nbsp;€</> : ""}</td>)}<td className="bleu">{sum(stores.map((s) => r(s)?.amount ?? 0))}&nbsp;€</td></tr>,
                          ];
                        })}
                        <tr className="bleu"><td><b>TOTAL BUDGET TRANSPORT</b></td>{stores.map((s) => <td key={s.id}>{cadAmount(s, o)}&nbsp;€</td>)}<td className="bleu">{sum(stores.map((s) => cadAmount(s, o)))}&nbsp;€</td></tr>
                      </tbody>
                    </table>
                    <hr />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {has5 && (
        <div className="pdv-wrapper mb-5">
          <div className="campagne-details-etape1">
            <h4 className="pdv p-y-md">Options : Carte Magique</h4>
            <table className="table table-hover table-sortable mb-5">
              <tbody><tr><td>
                {order.contact_required === null ? "Vous n'avez pas fait de choix concernant la demande de contact par le Service Carte Magique pour cette opération."
                  : order.contact_required ? "Vous avez demandé à être contacté prochainement par le Service Carte Magique pour cette opération."
                  : "Vous avez demandé à ne pas être contacté par le Service Carte Magique pour cette opération."}
              </td></tr></tbody>
            </table>
          </div>
        </div>
      )}

      <div className="pdv-wrapper mb-5">
        <div className="campagne-details-etape1">
          <h4 className="pdv p-y-md">Récapitulatif général</h4>
          {ops.map((o) => {
            const cat = (s: Store) => line(s, o)?.price ?? 0;
            const tr = (s: Store) => (has4 ? cadAmount(s, o) : 0);
            return (
              <div className="table-responsive p-a-md" key={o.id}>
                <table className="table table-bordered table-hover table-sortable mb-5">
                  <OpHead o={o} cols={stores.length + 2} sub="Récapitulatif général" />
                  <tbody>
                    <tr><td><b>POINT DE VENTE</b></td>{stores.map((s) => <td key={s.id}><b>{s.name}</b></td>)}<td><b>Total</b></td></tr>
                    <tr className="bg-vert"><td><b>BUDGET CATALOGUES</b></td>{stores.map((s) => <td key={s.id}>{nf(cat(s))} €</td>)}<td>{nf(sum(stores.map(cat)))} €</td></tr>
                    {has4 && <tr className="bg-bleuclair"><td><b>BUDGET CADENCES DE LIVRAISONS</b></td>{stores.map((s) => <td key={s.id}>{nf(tr(s))} €</td>)}<td>{nf(sum(stores.map(tr)))} €</td></tr>}
                    <tr className="bleu"><td><b>TOTAL BUDGET</b></td>{stores.map((s) => <td key={s.id}>{nf(cat(s) + tr(s))} €</td>)}<td className="bleu">{nf(sum(stores.map((s) => cat(s) + tr(s))))} €</td></tr>
                  </tbody>
                </table>
                <hr />
              </div>
            );
          })}
        </div>
      </div>

      <div className="col-12 text-center m-t-md actions">
        <Link className="btn btn-rouge-bordure" href="/espace/campagnes">Retour</Link>{" "}
        <a className="btn btn-vert" target="_blank" href={pdfHref}>Exporter en PDF</a>
      </div>
    </>
  );
}
