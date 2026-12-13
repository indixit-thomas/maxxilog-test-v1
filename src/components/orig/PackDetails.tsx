import type { Operation } from "@/lib/commande-rules";
const visualUrl = (name: string) => `/visuels/${encodeURIComponent(name)}`;

const dm = (d: string | null) => (d ? `${d.slice(8, 10)}/${d.slice(5, 7)}` : "");
const n = (v: number | null | undefined) => String(v ?? 0);

/** Tableau « Détails des opérations » (order_pack/common/pack_all_details.html.twig). */
export function PackDetails({ ops }: { ops: Operation[] }) {
  const row = (label: string, cell: (o: Operation) => React.ReactNode, hidden = false) => (
    <tr hidden={hidden}><td><b>{label}</b></td>{ops.map((o) => <td key={o.id}>{cell(o)}</td>)}</tr>
  );
  const simple = (o: Operation, p: number) => (o.is_degressive ? "NA" : <>{n(p)}&nbsp;€&nbsp;HT</>);
  return (
    <div className="table-responsive">
      <table className="table table-striped">
        <thead>
          <tr>
            <th scope="col" />
            {ops.map((o) => (
              <th scope="col" key={o.id}>{o.image && <img className="img-responsive img-op" src={visualUrl(o.image)} alt={`Opération ${o.name}`} />}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {row("Nom de l'opération", (o) => o.name)}
          {row("Livraison distributeurs", (o) => (o.distributor_delivery_date ? `${dm(o.distributor_delivery_date)} au plus tard` : "Distribution via Mediapost"))}
          {row("Validité", (o) => `Du ${dm(o.catalog_validity_start_date)} au ${dm(o.catalog_validity_end_date)}`)}
          {row("Format", (o) => `${n(o.format_length)} x ${n(o.format_width)} mm`)}
          {row("Pages", (o) => `${n(o.nb_pages)} pages`)}
          {row("Poids", (o) => `${Math.round((o.weight ?? 0) * 1000 * 1000) / 1000} gr.`)}
          {row("Colisage", (o) => `${n(o.nb_by_package)} ex. (1 palette = ${(o.nb_by_package ?? 0) * (o.nb_by_pallet ?? 0)} ex.)`)}
          {row("Minimum de commande", (o) => `${n(o.min_by_order)} catalogues`)}
          {row("Prix unitaire magasin", (o) => simple(o, o.price_store))}
          {row("Prix unitaire zone primaire", (o) => simple(o, o.price_primary), ops.some((o) => !o.cfg_no_order))}
          {row("Prix unitaire zone complémentaire", (o) => simple(o, o.price_complementary))}
          {row("Prix unitaire dégressif", (o) => (o.is_degressive ? (
            <ul>{o.tiers.map((t, i) => <li key={i}>{i === 0 ? 0 : o.tiers[i - 1].to + 1} à {t.to} ex. : {t.price}&nbsp;€&nbsp;HT</li>)}</ul>
          ) : "NA"))}
          {row("Taxe recyclage ", (o) => <>{n(o.recycling_fee)}&nbsp;€/1000 ex.</>)}
          {row("Repiquage", (o) => (o.has_repiquage ? "Oui" : "Non"))}
          {row("Livraisons cadencées", (o) => (o.has_cadenced ? "Oui" : "Non"))}
        </tbody>
      </table>
    </div>
  );
}
