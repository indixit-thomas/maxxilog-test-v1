import "@/styles/orig.css";
import { AsideToggle } from "./AsideToggle";

/** Gabarit d'origine (base.html.twig) : menu latéral, en-tête mobile, contenu et pied de page. */
export function OrigShell({ aside, greeting, children }: { aside: React.ReactNode; greeting: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="orig">
      <div className="app" id="app">
        <a id="scroll-to-top" href="#app"><i className="fa fa-long-arrow-up p-x-sm" /></a>
        {aside}
        <div id="content" className="app-content box-shadow-z0" role="main">
          <div className="app-header box-shadow d-lg-none">
            <div className="navbar navbar-toggleable-sm flex-row align-items-center">
              <AsideToggle />
              <ul className="nav navbar-nav ml-auto flex-row">
                <li><span className="nav-text">{greeting}</span></li>
              </ul>
            </div>
          </div>
          <div className="app-body" id="view">{children}</div>
        </div>
        <div className="app-footer">
          <div className="p-2 text-xs">
            <div className="pull-right text-muted py-2">
              &copy; Copyright 2026 <strong>Maxxilog</strong> <span>- v08.02.04</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
