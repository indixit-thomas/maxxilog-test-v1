import Link from "next/link";

const SUPPORT = { email: "support@maxxilog.fr", phone: "06 20 833 833", days: "Du lundi au vendredi", hours: "9h - 18h" };

/** Menu adhérent d'origine (navigation/member.html.twig). */
export function MemberAside({ greeting, hasPack }: { greeting: React.ReactNode; hasPack: boolean }) {
  return (
    <div id="aside" className="app-aside modal nav-dropdown">
      <div className="left navside" data-layout="column">
        <div className="navbar no-radius">
          <Link className="navbar-brand text-center" href="/espace">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/img/logo-plateforme.svg" alt="Logo Joué Club plateforme Maxxilog" className="img-brand-responsive" />
          </Link>
        </div>
        <div data-flex="">
          <nav className="scroll nav-light">
            <ul className="nav">
              <li className="bienvenue"><span className="nav-text">{greeting}</span></li>
              <li><Link href="/espace"><i className="fa fa-home" aria-hidden="true" /> <span className="nav-text">Accueil</span></Link></li>
              {hasPack && <li><Link href="/espace/campagnes"><i className="fa fa-rocket" aria-hidden="true" /> <span className="nav-text">Campagnes</span></Link></li>}
              <li><Link href="/espace/historique"><i className="fa fa-book" aria-hidden="true" /> <span className="nav-text">Mon Historique</span></Link></li>
              <li><Link href="/espace/distributeurs"><i className="fa fa-truck" aria-hidden="true" /> <span className="nav-text">Distributeurs</span></Link></li>
              <li><Link href="/espace/informations"><i className="fa fa-user" aria-hidden="true" /> <span className="nav-text">Mes informations</span></Link></li>
              <li className="support">
                <small>Support mail</small>
                <a href={`mailto:${SUPPORT.email}`}><i className="fa fa-envelope support-mail" aria-hidden="true" /> <span className="nav-text-support-mail"><b>{SUPPORT.email}</b></span></a>
                <small>Support téléphonique</small>
                <a href={`tel:${SUPPORT.phone.replace(/ /g, "")}`}><i className="fa fa-phone support-phone" aria-hidden="true" /> <span className="nav-text-support-phone">{SUPPORT.phone}</span></a>
                <p className="text-muted">{SUPPORT.days}<br />{SUPPORT.hours}<br />Prix d&apos;un appel local</p>
              </li>
              <li className="deconnexion">
                <a href="/deconnexion"><i className="fa fa-power-off" aria-hidden="true" /> <span className="nav-text">Déconnexion</span></a>
              </li>
            </ul>
          </nav>
        </div>
      </div>
    </div>
  );
}
