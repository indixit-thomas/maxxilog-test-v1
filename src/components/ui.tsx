// Éléments de page de l'administration, avec le balisage de l'outil d'origine (feuille de style d'origine).

/** Titre de page : bloc « titlePage » d'origine. */
export function PageTitle({ children }: { children: React.ReactNode; dot?: boolean }) {
  return (
    <div id="admin" className="padding">
      <div className="row"><div className="col-12"><h1>{children}</h1></div></div>
    </div>
  );
}

/** Bandeau bleu de section (h2 des pages « Gestion des campagnes » d'origine). */
export function Band({ children }: { children: React.ReactNode }) {
  return <h2 style={{ fontSize: "1.4rem", fontWeight: 600, marginBottom: 0, padding: "1.5rem", color: "#fff", background: "#244296" }}>{children}</h2>;
}

/** Encadré avec en-tête (titre à gauche, liens d'action à droite), comme les listes d'origine. */
export function Card({ title, actions, children, className = "" }: { title?: React.ReactNode; actions?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <div className={`padding ${className}`}>
      <div className="box">
        {(title || actions) && (
          <div className="box-header row">
            <div className="col-md-6"><h2>{title}</h2></div>
            <div className="col-md-6 text-right">{actions}</div>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}

/** Lien d'action d'en-tête d'encadré (icône Font Awesome grise + libellé). */
export function Action({ icon, children, ...a }: { icon: string; children: React.ReactNode } & React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a {...a}><i className={`fa fa-fw ${icon} text-muted`} /> <span>{children}</span></a>;
}

/** Le pied de page et le bouton « haut de page » font partie du gabarit d'origine. */
export function Footer() {
  return null;
}

export function Soon({ what }: { what: string }) {
  return (
    <div className="padding"><div className="box p-a-lg text-center text-muted">
      <p>{what}</p><p>Écran à venir dans la version de test.</p>
    </div></div>
  );
}

export const fmtDate = (d?: string | null) => (d ? d.split("-").reverse().join("/") : "");
export const fmtNum = (n: number) => n.toLocaleString("fr-FR").replace(/ | /g, " ");
