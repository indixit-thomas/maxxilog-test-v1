import { Suspense } from "react";
import Link from "next/link";
import { OrigNews } from "@/components/orig/OrigNews";
import { StrategyBlock } from "@/components/orig/StrategyBlock";
import { getMember } from "@/lib/member";
import { getMemberPacks } from "@/lib/commande";
import { title } from "@/lib/text";

async function Welcome() {
  const m = await getMember();
  const { open } = await getMemberPacks(m.jcUserId);
  return (
    <>
      <div className="identifiant">Bonjour {m.civilite} {title(m.prenom)} {title(m.nom)}</div>
      <h1>Bienvenue sur votre application marketing dédiée à la<br /><b>Gestion de vos catalogues publicitaires</b></h1>
      {open.length > 0 && <Link className="btn btn-bleu-bordure" href="/espace/campagnes"><i className="fa fa-book" aria-hidden="true" />Commander des catalogues</Link>}{" "}
      <Link className="btn btn-bleu-bordure" href="/espace/historique"><i className="fa fa-book" aria-hidden="true" />Consulter mon historique</Link>{" "}
      <Link className="btn btn-bleu-bordure" href="/espace/informations"><i className="fa fa-user" aria-hidden="true" />Consulter mes informations</Link>
    </>
  );
}

/** Accueil adhérent (home/memberHome.html.twig). */
export default function EspaceAccueil() {
  return (
    <>
      <Suspense fallback={null}><OrigNews role="ROLE_MEMBER" /></Suspense>
      <div id="page-accueil" className="padding">
        <div className="row">
          <div className="col-12">
            <div className="bienvenue box p-a-lg text-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/img/joueclub-magazines-bienvenue.jpg" alt="Bienvenue sur votre application marketing Joué Club" />
              <Suspense fallback={<h1>Bienvenue sur votre application marketing dédiée à la<br /><b>Gestion de vos catalogues publicitaires</b></h1>}><Welcome /></Suspense>
            </div>
            <Suspense fallback={null}><StrategyBlock role="ROLE_MEMBER" /></Suspense>
            <div className="bienvenue-info box p-a-lg">
              <h2 className="aide col-12 text-center m-b-lg">Besoin d&apos;aide pour utiliser la plateforme ?</h2>
              <div id="guide-pdf" className="text-center m-y-lg col-12 col-md-12">
                <span>Guide PDF</span>
                <a href="/guide">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/img/joueclub-guide.png" alt="Guide PDF Joué Club" />
                </a>
                <a className="btn btn-bleu-bordure" href="/guide"><i className="fa fa-download" />Cliquez pour télécharger</a>
              </div>
              <div className="notice m-t-lg col-12 col-md-6">
                <h2>Une application simple pour <b>gérer vos commandes de catalogues en 4 étapes</b></h2>
                <ol>
                  <li>Déterminez le <b>nombre d&apos;exemplaires à commander</b></li>
                  <li>Choisissez votre <b>point de livraison</b></li>
                  <li>Ajustez vos préférences de <b>facturation</b></li>
                  <li>Suivez <b>l&apos;état d&apos;avancement de votre commande</b></li>
                </ol>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
