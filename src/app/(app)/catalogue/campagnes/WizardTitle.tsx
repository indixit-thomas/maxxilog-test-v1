/** Titre des écrans de saisie d'une campagne ou d'une opération, avec la barre d'avancement d'origine. */
export function WizardTitle({ children, progress }: { children: React.ReactNode; progress: number }) {
  return (
    <div id="admin" className="padding">
      <div className="row">
        <div className="col-12"><h1>{children}</h1></div>
        <div className="col-12">
          <div className="progress">
            <div className="progress-bar bg-bleuclair" role="progressbar" style={{ width: `${progress}%` }} aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} />
          </div>
        </div>
      </div>
    </div>
  );
}
