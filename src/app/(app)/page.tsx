import { Suspense } from "react";
import { NewsBlock } from "@/components/NewsBlock";
import Link from "next/link";
import { FaTachometerAlt } from "react-icons/fa";
import { requireAdmin } from "@/lib/auth";

async function Hello() {
  const u = await requireAdmin();
  return <>Bonjour {u.civilite === "Madame" ? "Mme" : "M."} {u.prenom} {u.nom}</>;
}

export default function Accueil() {
  return (
    <div className="bg-white px-5 pt-12 pb-12 text-center">
      <Suspense fallback={null}><NewsBlock role="ROLE_ADMIN" /></Suspense>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/img/accueil-catalogues.png" alt="Catalogues JouéClub" className="mx-auto h-[265px]" />
      <p className="mt-14 h-8 text-[21px] italic"><Suspense><Hello /></Suspense></p>
      <p className="mt-4 text-[32px] leading-[48px]">
        Bienvenue sur votre application marketing dédiée à la<br />
        <b className="font-semibold">Gestion des opérations catalogues publicitaires</b>
      </p>
      <Link href="/tableau-de-bord" className="btn-outline mt-14 px-7 py-4"><FaTachometerAlt /> Consulter le tableau de bord</Link>
    </div>
  );
}
