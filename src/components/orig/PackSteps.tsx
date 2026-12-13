import Link from "next/link";
import type { Steps } from "@/lib/commande";

type Card = { n: string; cls: string; icon: string; todo: string; done: string; href: string; ready: boolean; ok: boolean };

function StepCard({ c }: { c: Card }) {
  return (
    <div className={`col-md-2 text-center ${c.cls} p-y-md`}>
      {c.ready && !c.ok ? (
        <Link className="etape-actuelle" href={c.href}>
          <i className={`fa ${c.icon} illu`} aria-hidden="true" />
          <p className="titre">{c.n}</p>
          <p className="description">{c.todo}</p>
          <i className="fa fa-pencil editer" aria-hidden="true" />
        </Link>
      ) : c.ok ? (
        <div className="etape-ok">
          <i className={`fa ${c.icon} illu`} aria-hidden="true" />
          <p className="titre">{c.n}</p>
          <p className="description">{c.done}</p>
          <i className="fa fa-check check" aria-hidden="true" />
        </div>
      ) : (
        <div className="etape-suivante">
          <i className="fa fa-clock-o illu" aria-hidden="true" />
          <p className="titre">{c.n}</p>
          <p className="description">{c.todo}</p>
          <i className="fa fa-pencil editer" aria-hidden="true" />
        </div>
      )}
    </div>
  );
}

/** Cartes des étapes d'une campagne (pack/index.html.twig). */
export function PackSteps({ slug, steps }: { slug: string; steps: Steps }) {
  const base = `/espace/campagnes/${encodeURIComponent(slug)}`;
  const cards: Card[] = [
    { n: "ÉTAPE 1", cls: "etape1", icon: "fa-cubes", todo: "Renseignez vos quantités et repiquages Catalogues", done: "Vos quantités et repiquages Catalogues sont enregistrés", href: `${base}/sommaire`, ready: true, ok: steps.s1 },
    { n: "ÉTAPE 2", cls: "etape2", icon: "fa-map-marker", todo: "Renseignez les lieux de livraison des Catalogues", done: "Vos lieux de livraison des Catalogues sont enregistrés", href: `${base}/etape-2`, ready: steps.s1, ok: steps.s2 },
    { n: "ÉTAPE 3", cls: "etape3", icon: "fa-eur", todo: "Ajustez vos paramètres de facturation", done: "Vos paramètres de facturation sont enregistrés", href: `${base}/etape-3`, ready: steps.s2, ok: steps.s3 },
  ];
  if (steps.has4) cards.push({ n: "ÉTAPE 4", cls: "etape4", icon: "fa-truck", todo: "Effectuez vos choix de cadences de livraison (si éligible)", done: "Vos cadences de livraison sont enregistrées", href: `${base}/etape-4`, ready: steps.s3, ok: steps.s4 });
  if (steps.has5) cards.push({ n: `ÉTAPE ${steps.has4 ? 5 : 4}`, cls: "etape5", icon: "fa-list", todo: "Indiquez vos choix en matière d'option marketing", done: "Vos choix en matière d'option marketing sont enregistrées", href: `${base}/etape-5`, ready: steps.s3 && (!steps.has4 || steps.s4), ok: steps.s5 });
  const recap = steps.s3 && (!steps.has4 || steps.s4) && (!steps.has5 || steps.s5);
  return (
    <div className="row">
      {cards.map((c) => <StepCard key={c.cls} c={c} />)}
      {recap && (
        <div className="col-md-2 text-center etape6 p-y-md">
          <Link className="etape-recap" href={`${base}/recapitulatif`}>
            <i className="fa fa-eye illu" aria-hidden="true" />
            <p className="titre">RÉCAPITULATIF</p>
            <p className="description">Accédez à votre récapitulatif général et à votre Budget indicatif</p>
            <i className="fa fa-arrow-circle-o-right voir" aria-hidden="true" />
          </Link>
        </div>
      )}
    </div>
  );
}
