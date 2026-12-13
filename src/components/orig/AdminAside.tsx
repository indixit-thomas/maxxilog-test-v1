"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const SUPPORT = { email: "support@maxxilog.fr", phone: "06 20 833 833", days: "Du lundi au vendredi", hours: "9h - 18h" };

type Sub = { label: string; href: string };
type Item = { label: string; icon: string; href?: string; children?: Sub[] };

// Menu d'origine (navigation/admin.html.twig). Les entrées propres à la nouvelle version sont placées à la fin de chaque rubrique.
const MENU: Item[] = [
  { label: "Accueil", icon: "fa-home", href: "/" },
  { label: "Tableau de bord", icon: "fa-dashboard", href: "/tableau-de-bord" },
  { label: "Catalogue", icon: "fa-rocket", children: [
    { label: "Campagnes", href: "/catalogue/campagnes" },
    { label: "Opérations", href: "/catalogue/operations" },
    { label: "Import campagne", href: "/catalogue/import" },
    { label: "Options", href: "/referentiel/options" },
    { label: "Catégories d'options", href: "/referentiel/categories-options" },
    { label: "Campagnes de l'historique", href: "/catalogue/historique" },
  ] },
  { label: "Utilisateurs", icon: "fa-users", children: [
    { label: "Adhérents", href: "/utilisateurs/adherents" },
    { label: "Contacts externes", href: "/referentiel/contacts-externes" },
    { label: "Comptes d'accès", href: "/utilisateurs/comptes" },
    { label: "Espace adhérent (test)", href: "/utilisateurs/espace-adherent" },
  ] },
  { label: "Référentiel", icon: "fa-database", children: [
    { label: "Sociétés", href: "/referentiel/societes" },
    { label: "Magasins", href: "/referentiel/magasins" },
    { label: "Points de livraison", href: "/referentiel/points-de-livraison" },
    { label: "Repiquages", href: "/referentiel/repiquages" },
  ] },
  { label: "Communication", icon: "fa-bullhorn", children: [
    { label: "Messages d'accueil", href: "/communication/actualites" },
    { label: "Stratégie de com", href: "/communication/strategie" },
    { label: "Mails groupés", href: "/communication" },
    { label: "Gestion relances", href: "/communication/relances" },
    { label: "Journal des envois", href: "/communication/journal" },
    { label: "Paramètres d'envoi", href: "/communication/parametres" },
  ] },
  { label: "Devis transport", icon: "fa-truck", href: "/devis-transport" },
];

const match = (path: string, href: string) => (href === "/" ? path === "/" : href === "/communication" ? path === href : path.startsWith(href));

/** Menu administrateur d'origine : rubriques dépliables (ui-nav), rubrique de la page courante ouverte. */
export function AdminAside(props: { greeting: React.ReactNode; logout: React.ReactNode }) {
  return <Suspense fallback={<AsideView path="" {...props} />}><WithPath {...props} /></Suspense>;
}

function WithPath(props: { greeting: React.ReactNode; logout: React.ReactNode }) {
  const path = usePathname();
  return <AsideView key={path} path={path} {...props} />;
}

function AsideView({ path, greeting, logout }: { path: string; greeting: React.ReactNode; logout: React.ReactNode }) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <div id="aside" className="app-aside modal nav-dropdown">
      <div className="left navside" data-layout="column">
        <div className="navbar no-radius">
          <Link className="navbar-brand text-center" href="/">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/img/logo-plateforme.svg" alt="Logo Joué Club plateforme Maxxilog" className="img-brand-responsive" />
          </Link>
        </div>
        <div data-flex="">
          <nav className="scroll nav-light">
            <ul className="nav">
              <li className="bienvenue"><span className="nav-text">{greeting}</span></li>
              {MENU.map((m) => m.href ? (
                <li key={m.label} className={match(path, m.href) ? "active" : ""}>
                  <Link href={m.href}><i className={`fa ${m.icon}`} aria-hidden="true" /> <span className="nav-text">{m.label}</span></Link>
                </li>
              ) : (
                <li key={m.label} className={open === m.label ? "active" : ""}>
                  <a role="button" onClick={() => setOpen(open === m.label ? null : m.label)}>
                    <i className={`fa ${m.icon}`} aria-hidden="true" /> <span className="nav-text">{m.label}</span>
                    <span className="nav-caret"><i className="fa fa-caret-down" /></span>
                  </a>
                  <ul className="nav-sub">
                    {m.children!.map((c) => (
                      <li key={c.href} className={match(path, c.href) ? "active" : ""}><Link href={c.href}><span className="nav-text">{c.label}</span></Link></li>
                    ))}
                  </ul>
                </li>
              ))}
              <li className="support">
                <small>Support mail</small>
                <a href={`mailto:${SUPPORT.email}`}><i className="fa fa-envelope support-mail" aria-hidden="true" /> <span className="nav-text-support-mail"><b>{SUPPORT.email}</b></span></a>
                <small>Support téléphonique</small>
                <a href={`tel:${SUPPORT.phone.replace(/ /g, "")}`}><i className="fa fa-phone" aria-hidden="true" /> <span className="nav-text">{SUPPORT.phone}</span></a>
                <p className="text-muted">{SUPPORT.days}<br />{SUPPORT.hours}<br />Prix d&apos;un appel local</p>
              </li>
              <li className="deconnexion">{logout}</li>
            </ul>
          </nav>
        </div>
      </div>
    </div>
  );
}
