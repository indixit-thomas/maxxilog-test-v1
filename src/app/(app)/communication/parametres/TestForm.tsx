"use client";
import { useActionState } from "react";
import { Alert } from "@/components/orig/Flash";
import { sendTestMessage } from "@/lib/communication-actions";

export function TestForm() {
  const [state, action, pending] = useActionState(sendTestMessage, undefined);
  return (
    <form action={action}>
      {state?.error && <Alert key={state.at} kind="danger">{state.error}</Alert>}
      {state?.ok && <Alert key={state.at} kind="success">{state.ok}</Alert>}
      <div className="form-group row">
        <label className="col-sm-3 form-control-label" htmlFor="test_email">Adresse e-mail</label>
        <div className="col-sm-9"><input id="test_email" name="email" type="email" className="form-control" /></div>
      </div>
      <div className="form-group row">
        <label className="col-sm-3 form-control-label" htmlFor="test_phone">Portable</label>
        <div className="col-sm-9"><input id="test_phone" name="phone" className="form-control" placeholder="06 12 34 56 78" /></div>
      </div>
      <div className="modal-footer"><button disabled={pending} className="btn danger p-x-md">{pending ? "Envoi…" : "Envoyer"}</button></div>
    </form>
  );
}
