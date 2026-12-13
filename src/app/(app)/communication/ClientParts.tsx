"use client";

/** Bouton « Supprimer » d'une fiche (formulaire de suppression d'origine, avec confirmation). */
export function DeleteForm({ action, confirmText }: { action: () => Promise<void>; confirmText: string }) {
  return (
    <form action={action} onSubmit={(e) => { if (!confirm(confirmText)) e.preventDefault(); }}>
      <button className="btn p-x-md btn-warning">Supprimer</button>
    </form>
  );
}

/** Choix du public cible (rôles), en cases à cocher. */
export function Audience({ name, options, checked }: { name: string; options: readonly { id: string; label: string }[]; checked: string[] }) {
  return (
    <>
      {options.map((a) => (
        <div key={a.id} className="form-check form-check-inline">
          <input type="checkbox" id={`${name}_${a.id}`} name={name} value={a.id} className="form-check-input has-value" defaultChecked={checked.includes(a.id)} />
          <label className="form-check-label" htmlFor={`${name}_${a.id}`}>{a.label}</label>
        </div>
      ))}
    </>
  );
}

/** Case à cocher seule, libellé à droite (« Mise en avant », « Urgent »…). */
export function Check({ name, label, checked }: { name: string; label: string; checked: boolean }) {
  return (
    <div className="form-check">
      <input type="checkbox" id={name} name={name} className="form-check-input has-value" defaultChecked={checked} />
      <label className="form-check-label" htmlFor={name}>{label}</label>
    </div>
  );
}
