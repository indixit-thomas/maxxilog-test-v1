"use client";
import Link from "next/link";
import { useActionState } from "react";
import { saveMember, type MemberFormState } from "./actions";
import type { AdminMember } from "@/lib/admin-members";

/** Ligne de formulaire Bootstrap de l'original (form-group row, libellé col-sm-3). */
const Row = ({ label, htmlFor, children, className = "" }: { label: string; htmlFor?: string; children: React.ReactNode; className?: string }) => (
  <div className="form-group row">
    <label className="col-sm-3 form-control-label" htmlFor={htmlFor}>{label}</label>
    <div className={`col-sm-9 ${className}`}>{children}</div>
  </div>
);

export function MemberForm({ m, zones }: { m: AdminMember; zones: { id: number; name: string }[] }) {
  const [state, action, pending] = useActionState<MemberFormState, FormData>(saveMember.bind(null, m.id), undefined);
  // Après une erreur, le formulaire est recréé avec les valeurs saisies (sinon il reviendrait aux valeurs d'origine).
  const v = state?.values;
  return (
    <form key={state?.at ?? 0} action={action}>
      <Row label="Nom"><input className="form-control" value={m.name} disabled /></Row>
      <Row label="Prénoms"><input className="form-control" value={m.surnames} disabled /></Row>
      <Row label="Identifiant utilisateur"><input className="form-control" value={m.username} disabled /></Row>
      <Row label="Zone géographique" htmlFor="m-zone">
        <select id="m-zone" name="country_id" required defaultValue={v ? v.country_id : m.country_id ?? ""} className="form-control">
          <option value="">Sélectionnez une valeur</option>
          {zones.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}
        </select>
      </Row>
      {([["accept_email", "Accepte e-mail", m.accept_email], ["accept_sms", "Accepte sms", m.accept_sms]] as const).map(([name, label, on]) => (
        <Row key={name} label="" className="text-left">
          <div className="form-group"><div className="form-check">
            <input type="checkbox" id={`member_${name}`} name={name} className="has-value form-check-input" defaultChecked={v ? v[name] === "on" : on} />{" "}
            <label className="form-check-label" htmlFor={`member_${name}`}>{label}</label>
          </div></div>
        </Row>
      ))}
      <Row label="E-mail" htmlFor="m-email"><input id="m-email" name="email" type="text" required defaultValue={v ? v.email : m.email ?? ""} className="form-control" /></Row>
      <Row label="Contacts suppléants" htmlFor="m-sub" className="contact-inputs">
        <textarea id="m-sub" name="substitute" defaultValue={v ? v.substitute : m.substitute ?? ""} rows={2} className="form-control" />
        <span className="help-block m-b-none">Séparer les adresses e-mails par un retour à la ligne (touche Entrée)</span>
      </Row>
      {state?.error && <div className="alert alert-danger" role="alert">{state.error}</div>}
      <div className="modal-footer">
        <Link href="/utilisateurs/adherents"><button className="btn dark-white p-x-md" type="button">Annuler</button></Link>
        <button type="submit" className="btn danger p-x-md" disabled={pending}>{pending ? "Enregistrement…" : "Enregistrer"}</button>
      </div>
    </form>
  );
}
