import { Suspense } from "react";
import Link from "next/link";
import { OrigNews } from "@/components/orig/OrigNews";
import { StrategyBlock } from "@/components/orig/StrategyBlock";
import { requireAdmin } from "@/lib/auth";

async function Hello() {
  const u = await requireAdmin();
  return <>Bonjour {u.civilite === "Madame" ? "Mme" : "M."} {u.prenom} {u.nom}</>;
}

/** Accueil administrateur (home/adminHome.html.twig). */
export default function Accueil() {
  return (
    <>
      <Suspense fallback={null}><OrigNews role="ROLE_ADMIN" /></Suspense>
      <div id="page-accueil" className="padding">
        <div className="row">
          <div className="col-12">
            <div className="bienvenue box p-a-lg text-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/img/joueclub-magazines-bienvenue.jpg" alt="Bienvenue sur votre application marketing Joué Club" />
              <div className="identifiant"><Suspense><Hello /></Suspense></div>
              <h1>Bienvenue sur votre application marketing dédiée à la<br />
                <b>Gestion des opérations catalogues publicitaires</b></h1>
              <Link className="btn btn-bleu-bordure" href="/tableau-de-bord"><i className="fa fa-dashboard" aria-hidden="true" />Consulter le tableau de bord</Link>
            </div>
            <Suspense fallback={null}><StrategyBlock role="ROLE_ADMIN" /></Suspense>
          </div>
        </div>
      </div>
    </>
  );
}
