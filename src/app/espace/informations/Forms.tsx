"use client";
import { useActionState } from "react";
import { Alert } from "@/components/orig/Flash";
import { saveDelegation, savePrefs, type InfoState } from "./actions";

function Msg({ state }: { state: InfoState }) {
  if (state?.error) return <Alert key={state.at} kind="danger">{state.error}</Alert>;
  if (state?.ok) return <Alert key={state.at} kind="success">{state.ok}</Alert>;
  return null;
}

export function PrefsForm({ mail, sms }: { mail: boolean; sms: boolean }) {
  const [state, action, pending] = useActionState<InfoState, FormData>(savePrefs, undefined);
  return (
    <form action={action}>
      <Msg state={state} />
      <div className="pref-comm">
        <h3>Préférences de communication (minimum 1 requis)</h3>
        <label className="md-check-adh"><input type="checkbox" name="accept_email" className="checkbox-adh" defaultChecked={mail} /> <label>E-mail</label></label>
        <label className="md-check-adh"><input type="checkbox" name="accept_sms" className="checkbox-adh" defaultChecked={sms} /> <label>SMS</label></label>
      </div>
      <div className="text-right"><button type="submit" className="btn btn-vert" disabled={pending}>Enregistrer les modifications</button></div>
    </form>
  );
}

export function DelegationForm({ isSub, substitute }: { isSub: boolean; substitute: string }) {
  const [state, action, pending] = useActionState<InfoState, FormData>(saveDelegation, undefined);
  return (
    <form action={action}>
      <div className="box p-a-md">
        <Msg state={state} />
        <label className="md-check-adh">
          <input type="checkbox" name="is_substitute" className="checkbox-adh" defaultChecked={isSub} />
          <i className="vert"></i>
          <label>Je souhaite déléguer / avertir une autre personne</label>
        </label>
        <div className="form-group row">
          <label className="col-sm-2 form-control-label"><label>E-mail(s)</label><span className="asterisque">*</span></label>
          <div className="col-sm-10">
            <textarea name="substitute" className="form-control" defaultValue={substitute} />
            <span className="help-block m-b-none">Séparer les adresses e-mails par un retour à la ligne (touche Entrée)</span>
          </div>
        </div>
        <div className="text-right"><button type="submit" className="btn btn-vert" disabled={pending}>Enregistrer les modifications</button></div>
      </div>
    </form>
  );
}
