import { Flash } from "@/components/orig/Flash";
import { Suspense } from "react";
import { PackSteps } from "@/components/orig/PackSteps";
import { Collapse } from "@/components/orig/Collapse";
import { fmtDate } from "@/components/ui";
import { getMember } from "@/lib/member";
import { getMemberPacks, loadOrderContext } from "@/lib/commande";
import { visualUrl } from "@/lib/visuals";
import { sanitizeHtml } from "@/lib/html";

async function PackBlock({ uid, slug }: { uid: number; slug: string }) {
  const c = await loadOrderContext(uid, slug);
  if (!c) return null;
  const { pack, ops, steps } = c;
  return (
    <div className="campagne box p-a-lg">
      <div className="row">
        <div className="etapes col-md-12">
          <div className="titre-campagne">
            <h3 className="text-center text-md-left">Campagne {pack.name}</h3>
            <div className="date-campagne">Du {fmtDate(pack.validity_start_date)} au {fmtDate(pack.validity_end_date)}</div>
          </div>
          <div className="row liste-operations-campagne">
            <div className="col-12"><h4 className="p-y-md">Opérations concernées par cette campagne :</h4></div>
            {ops.map((o) => (
              <div key={o.id} className="col-md-2 text-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {o.image && <img className="img-responsive img-op" src={visualUrl(o.image)!} alt={`Opération ${o.name}`} />}
                <h5>{o.name}</h5>
                <div dangerouslySetInnerHTML={{ __html: sanitizeHtml(o.description ?? "") }} />
                {o.catalog_validity_start_date && <p>Valide du {fmtDate(o.catalog_validity_start_date)} au {fmtDate(o.catalog_validity_end_date)}</p>}
              </div>
            ))}
          </div>
          <PackSteps slug={pack.slug} steps={steps} />
        </div>
      </div>
      <Collapse id={`collapse-${pack.id}`} className="details text-center bleu"
        label={<>Détails de la campagne<br /><i className="fa fa-chevron-down rotate" aria-hidden="true" /></>}>
        <div className="row">
          <div className="col-md-6 description">
            <h4>Description de la {pack.name}</h4>
            <div dangerouslySetInnerHTML={{ __html: sanitizeHtml(pack.description ?? "") }} />
          </div>
          <div className="col-md-6 pdf" />
        </div>
      </Collapse>
    </div>
  );
}

async function List() {
  const m = await getMember();
  const { open } = await getMemberPacks(m.jcUserId);
  return <>{open.map((p) => <PackBlock key={p.id} uid={m.jcUserId} slug={p.slug} />)}</>;
}

/** Campagnes en cours (pack/index.html.twig). */
export default function Campagnes() {
  return (
    <div id="page-operations" className="padding">
      <div className="row"><div className="col-12"><h1>Gestion des Campagnes</h1></div></div>
      <Flash />
      <section id="campagne-cours">
        <div className="row">
          <div className="col-12">
            <h2>Campagnes en cours</h2>
            <Suspense fallback={null}><List /></Suspense>
          </div>
        </div>
      </section>
    </div>
  );
}
