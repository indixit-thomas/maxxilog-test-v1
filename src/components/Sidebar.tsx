"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState } from "react";
import { FaHome, FaTachometerAlt, FaRocket, FaUsers, FaDatabase, FaBullhorn, FaTruck, FaEnvelope, FaPhoneAlt, FaCaretDown, FaHistory, FaUser } from "react-icons/fa";

type Item = { label: string; href?: string; icon: React.ReactNode; children?: { label: string; href: string }[] };

const MENU: Item[] = [
  { label: "Accueil", href: "/", icon: <FaHome /> },
  { label: "Tableau de bord", href: "/tableau-de-bord", icon: <FaTachometerAlt /> },
  { label: "Catalogue", icon: <FaRocket />, children: [
    { label: "Gestion des campagnes", href: "/catalogue/campagnes" },
    { label: "Liste des opérations", href: "/catalogue/operations" },
    { label: "Importation des données", href: "/catalogue/import" },
    { label: "Options", href: "/referentiel/options" },
    { label: "Catégories d'options", href: "/referentiel/categories-options" },
    { label: "Campagnes de l'historique", href: "/catalogue/historique" },
  ] },
  { label: "Utilisateurs", icon: <FaUsers />, children: [
    { label: "Gestion des adhérents", href: "/utilisateurs/adherents" },
    { label: "Espace adhérent (test)", href: "/utilisateurs/espace-adherent" },
    { label: "Contacts externes", href: "/referentiel/contacts-externes" },
    { label: "Comptes d'accès", href: "/utilisateurs/comptes" },
  ] },
  { label: "Référentiel", icon: <FaDatabase />, children: [
    { label: "Sociétés", href: "/referentiel/societes" },
    { label: "Magasins", href: "/referentiel/magasins" },
    { label: "Points de livraison", href: "/referentiel/points-de-livraison" },
    { label: "Repiquages", href: "/referentiel/repiquages" },
  ] },
  { label: "Communication", icon: <FaBullhorn />, children: [
    { label: "Envoi de messages", href: "/communication" },
    { label: "Actualités", href: "/communication/actualites" },
    { label: "Gestion des relances", href: "/communication/relances" },
    { label: "Journal des envois", href: "/communication/journal" },
    { label: "Paramètres d'envoi", href: "/communication/parametres" },
  ] },
  { label: "Devis transport", href: "/devis-transport", icon: <FaTruck /> },
];

const MEMBER_MENU: Item[] = [
  { label: "Accueil", href: "/espace", icon: <FaHome /> },
  { label: "Campagnes", href: "/espace/campagnes", icon: <FaRocket /> },
  { label: "Mon Historique", href: "/espace/historique", icon: <FaHistory /> },
  { label: "Distributeurs", href: "/espace/distributeurs", icon: <FaTruck /> },
  { label: "Mes informations", href: "/espace/informations", icon: <FaUser /> },
];

type Extra = { greeting: React.ReactNode; logout: React.ReactNode; member?: boolean };

export function Sidebar(props: Extra) {
  return <Suspense fallback={<SidebarView pathname="" {...props} />}><SidebarWithPath {...props} /></Suspense>;
}

function SidebarWithPath(props: Extra) {
  return <SidebarView pathname={usePathname()} {...props} />;
}

function SidebarView({ pathname, greeting, logout, member }: { pathname: string } & Extra) {
  const menu = member ? MEMBER_MENU : MENU;
  const home = member ? "/espace" : "/";
  const [open, setOpen] = useState<string | null>(
    menu.find((m) => m.children?.some((c) => pathname.startsWith(c.href)))?.label ?? null,
  );
  return (
    <aside className="fixed inset-y-0 left-0 z-20 flex w-[240px] flex-col overflow-y-auto bg-navy text-white">
      <Link href={home} className="block bg-white px-5 py-[6px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/img/logo.png" alt="JouéClub - plateforme de commande Maxxilog" className="mx-auto h-[60px]" />
      </Link>
      <div className="px-4 pt-4 pb-3 text-[13px] italic leading-[18px] opacity-90">{greeting}</div>
      <nav className="pb-2">
        {menu.map((m) => {
          const active = m.href ? (m.href === home ? pathname === home : pathname.startsWith(m.href)) : false;
          const row = "flex w-full items-center gap-3 px-4 py-[11px] text-[15px] font-medium hover:bg-white/10";
          if (!m.children)
            return (
              <Link key={m.label} href={m.href!} className={`${row} ${active ? "bg-white/10" : ""}`}>
                <span className="w-4">{m.icon}</span>{m.label}
              </Link>
            );
          const isOpen = open === m.label;
          return (
            <div key={m.label}>
              <button className={row} onClick={() => setOpen(isOpen ? null : m.label)}>
                <span className="w-4">{m.icon}</span>{m.label}
                <FaCaretDown className={`ml-auto opacity-70 transition ${isOpen ? "rotate-180" : ""}`} />
              </button>
              {isOpen && (
                <div className="bg-navy-dark/60 py-1">
                  {m.children.map((c) => (
                    <Link key={c.href} href={c.href}
                      className={`block py-2 pr-4 pl-11 text-[14px] hover:bg-white/10 ${pathname.startsWith(c.href) ? "font-semibold" : "opacity-90"}`}>
                      {c.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </nav>
      <div className="bg-navy-dark px-4 py-5 text-[13px]">
        <p>Support mail</p>
        <p className="mt-2 flex items-center gap-3 font-bold"><FaEnvelope /> support@maxxilog.fr</p>
        <p className="mt-3">Support téléphonique</p>
        <p className="mt-2 flex items-center gap-3 text-[15px]"><FaPhoneAlt /> 06 20 833 833</p>
        <p className="mt-2 text-[11px] leading-4 opacity-70">Du lundi au vendredi<br />9h - 18h<br />Prix d&apos;un appel local</p>
      </div>
      {logout}
    </aside>
  );
}
