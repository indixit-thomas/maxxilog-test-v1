import Link from "next/link";

/** Prestataires de distribution (delivery/index.html.twig). */
export default function DistributeursPage() {
  return (
    <div id="page-etape" className="padding">
      <div className="row"><div className="col-12"><h1>Prestataires de distribution</h1></div></div>
      <section id="contenu-etape1">
        <h2>Visualisez et ajustez vos zones de distribution</h2>
        <div className="row">
          <div className="col-12">
            <div className="box p-a-lg">
              <div className="text-center distributeurs">
                <a href="https://mediapilot.mediapost.fr" target="_blank" rel="noreferrer" title="Site internet de Médiapilot">
                  <img src="/img/mediapilot-logo-transparent.png" alt="Médiapilot" />
                </a>
              </div>
              <div className="box p-a-lg">
                <p>Cliquez sur le bouton Médiapilot pour définir vos zones de distribution.</p>
                <p>Si vous passez par Adrexo/Milee ou par un prestataire de distribution local, contactez-les directement.</p>
                <p>Après cette étape, nous vous invitons à passer commande de catalogues/dépliants sur Maxxilog.</p>
              </div>
              <div className="text-center m-t-md actions">
                <Link className="btn btn-bleu-bordure" href="/espace">Retour</Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
