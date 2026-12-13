import { Suspense } from "react";
import Link from "next/link";
import { getMember } from "@/lib/member";
import { getOperations } from "@/lib/commande";
import { q, today } from "@/lib/jc";
import { IMAGE_SQL, visualUrl } from "@/lib/visuals";
import { Collapse } from "@/components/orig/Collapse";
import { PackDetails } from "@/components/orig/PackDetails";
import { sanitizeHtml } from "@/lib/html";

type ClosedPack = { id: number; name: string; slug: string; description: string | null; start: string; ordered: boolean };
type ClosedOp = {
  id: number; name: string; start: string; image: string | null; canceled: boolean; ordered: boolean;
  distributor_delivery_date: string | null; catalog_validity_start_date: string | null; catalog_validity_end_date: string | null;
  format_length: number | null; format_width: number | null; nb_pages: number | null; weight: number | null;
  nb_by_package: number | null; nb_by_pallet: number | null; min_by_order: number | null; price: number | null;
  is_degressive: boolean; tiers: { to: number; price: number }[]; recycling_fee: number | null; has_repiquage: boolean; has_cadenced: boolean; has_contact: boolean;
};

const dm = (d: string | null) => (d ? `${d.slice(8, 10)}/${d.slice(5, 7)}` : "");
const dmy = (d: string | null) => (d ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : "");

function Done({ cls, icon, title, children }: { cls: string; icon: string; title: string; children: React.ReactNode }) {
  return (
    <div className={`col-md-2 text-center ${cls} p-y-md`}>
      <div className="etape-ok">
        <i className={`fa ${icon} illu`} aria-hidden="true" />
        <p className="titre">{title}</p>
        <p className="description">{children}</p>
        <i className="fa fa-check check" aria-hidden="true" />
      </div>
    </div>
  );
}

async function PackBlock({ p }: { p: ClosedPack }) {
  const ops = await getOperations(p.id);
  const has4 = ops.some((o) => o.has_cadenced), has5 = ops.some((o) => o.has_contact);
  return (
    <div className="box p-a-lg">
      <div className="row">
        <div className="etapes col-md-10">
          <h3 className="text-center text-md-left">Campagne {p.name}</h3><span className="etat text-center text-md-left">Cette campagne est terminée !</span>
          <div className="row liste-operations-campagne">
            <div className="col-12"><h4 className="p-y-md">Opérations concernées par cette campagne :</h4></div>
            {ops.map((o) => (
              <div key={o.id} className="col-md-2 text-center">
                {o.image && <img className="img-responsive img-op" src={visualUrl(o.image)!} alt={`Opération ${o.name}`} />}
                <h5>{o.name}</h5>
                {o.catalog_validity_start_date && <p>Valide du {dmy(o.catalog_validity_start_date)} au {dmy(o.catalog_validity_end_date)}</p>}
              </div>
            ))}
          </div>
          <div className="row">
            <Done cls="etape1" icon="fa-cubes" title="ÉTAPE 1">Vos quantités et repiquages Catalogues sont enregistrés</Done>
            <Done cls="etape2" icon="fa-map-marker" title="ÉTAPE 2">Vos lieux de livraison des Catalogues sont enregistrés</Done>
            <Done cls="etape3" icon="fa-map-marker" title="ÉTAPE 3">Vos paramètres de facturation sont enregistrés</Done>
            {has4 && <Done cls="etape4" icon="fa-truck" title="ÉTAPE 4">Vos cadences de livraison sont enregistrées</Done>}
            {has5 && <Done cls="etape5" icon="fa-list" title="ÉTAPE 5">Vos choix en matière d&apos;Options Marketing sont enregistrées</Done>}
            <div className="col-md-2 text-center etape6 p-y-md">
              {p.ordered ? (
                <Link className="etape-recap" href={`/espace/campagnes/${encodeURIComponent(p.slug)}/recapitulatif`}>
                  <i className="fa fa-eye illu" aria-hidden="true" />
                  <p className="titre">RÉCAPITULATIF</p>
                  <p className="description">Accédez à votre récapitulatif général et à votre Budget indicatif</p>
                  <i className="fa fa-arrow-circle-o-right voir" aria-hidden="true" />
                </Link>
              ) : (
                <a className="etape-recap">
                  <i className="fa fa-eye illu" aria-hidden="true" />
                  <p className="titre">Terminé</p>
                  <p className="description">Vous n&apos;avez pas commandé d&apos;exemplaire</p>
                  <i className="fa fa-check check" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
      <Collapse id={`collapse-${p.id}`} className="details text-center bleu"
        label={<>Détails de la campagne<br /><i className="fa fa-chevron-down rotate" aria-hidden="true" /></>}>
        <div className="row">
          <div className="col-md-6 description">
            <h4>Description de la {p.name}</h4>
            <div dangerouslySetInnerHTML={{ __html: sanitizeHtml(p.description ?? "") }} />
          </div>
          <div className="col-md-6 pdf" />
        </div>
        <div className="row"><div className="col-12" /><div className="col-12"><PackDetails ops={ops} /></div></div>
      </Collapse>
    </div>
  );
}

/** Opération d'avant les campagnes (ancien modèle de commande par opération). */
function OpBlock({ o }: { o: ClosedOp }) {
  const rows: [string, React.ReactNode][] = [
    ["Nom de l'opération", o.name],
    ["Livraison distributeurs", o.distributor_delivery_date ? `${dm(o.distributor_delivery_date)} au plus tard` : "Pas de distribution"],
    ["Validité", `Du ${dm(o.catalog_validity_start_date)} au ${dm(o.catalog_validity_end_date)}`],
    ["Format", `${o.format_length ?? ""} x ${o.format_width ?? ""} mm`],
    ["Pages", `${o.nb_pages ?? ""} pages`],
    ["Poids", `${Math.round((o.weight ?? 0) * 1000 * 1000) / 1000} gr.`],
    ["Colisage", `${o.nb_by_package ?? ""} ex. (1 palette = ${(o.nb_by_package ?? 0) * (o.nb_by_pallet ?? 0)} ex.)`],
    ["Minimum de commande", `${o.min_by_order ?? ""} catalogues`],
    ["Prix unitaire", o.is_degressive
      ? <ul>{o.tiers.map((t, i) => <li key={i}>{i === 0 ? 0 : o.tiers[i - 1].to + 1} à {t.to} ex. : {t.price}&nbsp;€&nbsp;HT</li>)}</ul>
      : <>{o.price ?? ""}&nbsp;€&nbsp;HT</>],
    ["Taxe recyclage ", <>{o.recycling_fee ?? 0}&nbsp;€/1000 ex.</>],
    ["Repiquage", o.has_repiquage ? "Oui" : "Non"],
    ["Livraisons cadencées", o.has_cadenced ? "Oui" : "Non"],
  ];
  return (
    <div className="box p-a-lg">
      <div className="row">
        <div className="col-md-2">
          <div className="visuel-catalogue text-center text-md-left">
            {o.image && <img className="img-responsive" src={visualUrl(o.image)!} alt={`Opération ${o.name}`} />}
          </div>
        </div>
        <div className="etapes col-md-10">
          <h3 className="text-center text-md-left">Opération {o.name}</h3>
          {o.canceled ? <span className="etat text-center text-md-left text-danger">Cette opération est annulée !</span>
            : <span className="etat text-center text-md-left">Cette opération est terminée !</span>}
          <div className="row">
            <Done cls="etape1" icon="fa-cubes" title="Commande"><span>Étape 1 :</span>Votre quantité de catalogue est enregistrée</Done>
            <Done cls="etape2" icon="fa-map-marker" title="Livraison"><span>Étape 2 :</span>Vos points de livraison sont enregistrés</Done>
            <Done cls="etape3" icon="fa-eur" title="Facturation"><span>Étape 3 :</span>Vos paramètres de facturation sont enregistrés</Done>
            {o.has_contact && <Done cls="etape4" icon="fa-sliders" title="Options"><span>Étape 4 :</span>Vos options Carte Magique sont enregistrées</Done>}
            <div className="col-md-2 text-center etape5 p-y-md">
              <a className="etape-recap">
                <i className="fa fa-eye illu" aria-hidden="true" />
                <p className="titre">Terminé</p>
                <p className="description">{o.ordered ? "Votre commande est enregistrée" : "Vous n'avez pas commandé d'exemplaire"}</p>
                <i className="fa fa-check check" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
        <div className="col-md-12">
          <Collapse id={`collapse-op-${o.id}`} className="details text-center bleu"
            label={<>Détails de l&apos;operation<br /><i className="fa fa-chevron-down rotate" aria-hidden="true" /></>}>
            <div className="table-responsive">
              <table className="table table-striped">
                <tbody>{rows.map(([l, v]) => <tr key={l}><td><b>{l}</b></td><td>{v}</td></tr>)}</tbody>
              </table>
            </div>
          </Collapse>
        </div>
      </div>
    </div>
  );
}

async function List() {
  const m = await getMember();
  const t = today();
  // Comme l'original : toutes les campagnes terminées et toutes les opérations hors campagne terminées ou annulées, de la plus récente à la plus ancienne.
  const [packs, ops] = await Promise.all([
    q<ClosedPack>(
      `select p.id, p.name, p.slug, p.description, to_char(p.validity_start_date, 'YYYY-MM-DD') start,
              exists (select 1 from jc.order_pack o where o.pack_id = p.id and o.user_id = $2 and not coalesce(o.is_draft, false)) ordered
         from jc.pack p where p.validity_end_date < $1 order by p.id desc`, [t, m.jcUserId]),
    q<ClosedOp>(
      `select o.id, o.name, to_char(o.operation_validity_start_date, 'YYYY-MM-DD') start, ${IMAGE_SQL()}, coalesce(o.is_canceled, false) canceled,
              exists (select 1 from jc.orders x where x.operation_id = o.id and x.user_id = $2) ordered,
              o.distributor_delivery_date, o.catalog_validity_start_date, o.catalog_validity_end_date, o.format_length, o.format_width,
              o.nb_pages, o.weight, o.nb_by_package, o.nb_by_pallet, o.min_by_order, o.price, coalesce(o.is_degressive_price, false) is_degressive,
              coalesce((select json_agg(json_build_object('to', x.to_value, 'price', x.price) order by x.to_value) from jc.operation_prices x where x.operation_id = o.id), '[]') tiers,
              o.recycling_fee, o.repiquage_id is not null has_repiquage, coalesce(o.has_cadenced_deliveries, false) has_cadenced,
              coalesce(o.is_contact_for_options_enabled, false) has_contact
         from jc.operations o
        where not coalesce(o.is_in_pack, false) and (o.operation_validity_end_date < $1 or coalesce(o.is_canceled, false))`, [t, m.jcUserId]),
  ]);
  const items = [
    ...packs.map((p) => ({ key: `${p.start}-${String(p.id).padStart(6, "0")}`, el: <PackBlock key={`p${p.id}`} p={p} /> })),
    ...ops.map((o) => ({ key: `${o.start}-${String(o.id).padStart(6, "0")}`, el: <OpBlock key={`o${o.id}`} o={o} /> })),
  ].sort((a, b) => (a.key < b.key ? 1 : -1));
  return <>{items.map((i) => i.el)}</>;
}

/** Mon historique de commande (member_order_history/index.html.twig). */
export default function Historique() {
  return (
    <div id="page-operations" className="padding">
      <div className="row"><div className="col-12"><h1>Mon historique de commande</h1></div></div>
      <section id="ope-termine">
        <div className="row">
          <div className="col-12">
            <Suspense fallback={<p>Chargement…</p>}><List /></Suspense>
          </div>
        </div>
      </section>
    </div>
  );
}
