"use client";
import { useActionState } from "react";
import { createAccount, resetAccount } from "@/lib/auth-actions";

const Field = ({ name, label, type = "text", required }: { name: string; label: string; type?: string; required?: boolean }) => (
  <div className="form-group row">
    <label className="col-sm-3 form-control-label" htmlFor={`c-${name}`}>{label}</label>
    <div className="col-sm-9"><input id={`c-${name}`} name={name} type={type} required={required} className="form-control" /></div>
  </div>
);

export function CreateForm() {
  const [state, action, pending] = useActionState(createAccount, undefined);
  return (
    <form action={action}>
      <Field name="nom" label="Nom" required />
      <Field name="prenom" label="Prénom" />
      <Field name="email" label="E-mail" type="email" required />
      <input type="hidden" name="role" value="admin" />
      <div className="form-group row"><div className="col-sm-9 offset-sm-3">
        <span className="help-block m-b-none">Ce formulaire crée un compte administrateur. Pour un adhérent : Utilisateurs → Adhérents → fiche de l&apos;adhérent → « Accès à la plateforme ».</span>
      </div></div>
      {state?.error && <div role="alert" className="alert alert-danger">{state.error}</div>}
      {state?.ok && <div role="status" className="alert alert-success">{state.ok}</div>}
      <div className="modal-footer"><button type="submit" disabled={pending} className="btn danger p-x-md">{pending ? "Création…" : "Créer"}</button></div>
    </form>
  );
}

export function ResetButton({ id }: { id: number }) {
  const [state, action, pending] = useActionState(resetAccount, undefined);
  return (
    <form action={action} className="d-inline-block">
      <input type="hidden" name="id" value={id} />
      <button type="submit" disabled={pending} className="btn btn-link p-a-0" title="Réinitialiser le mot de passe"><i className="fa fa-fw fa-key text-muted text-lg m-l" /></button>
      {state?.ok && <div role="status" className="alert alert-success m-t-sm">{state.ok}</div>}
    </form>
  );
}
