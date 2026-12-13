import { Suspense } from "react";
import { NewsBlock } from "@/components/NewsBlock";
import Link from "next/link";
import { FaShoppingCart, FaHistory, FaUser } from "react-icons/fa";
import { getMember } from "@/lib/member";

async function Hello() {
  const m = await getMember();
  return <>Bonjour {m.civilite} {m.prenom} {m.nom}</>;
}

const STEPS = [
  ["Étape 1", "Je saisis mes quantités et mes repiquages pour chacun de mes magasins."],
  ["Étape 2", "Je choisis mes lieux de livraison."],
  ["Étape 3", "Je répartis la facturation entre mes sociétés."],
  ["Récapitulatif", "Je vérifie mon budget indicatif et je valide ma commande."],
];

export default function EspaceAccueil() {
  return (
    <div className="bg-white px-5 pt-12 pb-12 text-center">
      <Suspense fallback={null}><NewsBlock role="ROLE_MEMBER" /></Suspense>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/img/accueil-catalogues.png" alt="Catalogues JouéClub" className="mx-auto h-[265px]" />
      <p className="mt-14 h-8 text-[21px] italic"><Suspense><Hello /></Suspense></p>
      <p className="mt-4 text-[32px] leading-[48px]">
        Bienvenue sur votre application marketing dédiée à la<br />
        <b className="font-semibold">Gestion des opérations catalogues publicitaires</b>
      </p>
      <div className="mt-12 flex flex-wrap justify-center gap-5">
        <Link href="/espace/campagnes" className="btn-solid px-7 py-4"><FaShoppingCart /> Commander des catalogues</Link>
        <Link href="/espace/historique" className="btn-outline px-7 py-4"><FaHistory /> Consulter mon historique</Link>
        <Link href="/espace/informations" className="btn-outline px-7 py-4"><FaUser /> Consulter mes informations</Link>
      </div>
      <div className="mx-auto mt-14 max-w-[760px] text-left">
        <p className="mb-4 text-[18px] font-semibold">Pour commander, 4 étapes :</p>
        <ol className="space-y-3">
          {STEPS.map(([t, d], i) => (
            <li key={t} className="flex items-start gap-4">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand text-white">{i + 1}</span>
              <span className="pt-1"><b>{t}</b> – {d}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
