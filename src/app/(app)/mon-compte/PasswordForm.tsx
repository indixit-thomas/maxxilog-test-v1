"use client";
import Link from "next/link";
import { useActionState } from "react";
import { changePassword } from "@/lib/auth-actions";

const FIELDS = [
  { name: "current", label: "Mot de passe actuel", auto: "current-password" },
  { name: "next", label: "Nouveau mot de passe", auto: "new-password", min: 12 },
  { name: "confirm", label: "Confirmer", auto: "new-password" },
];

/** Changement de mot de passe. `orig` : balisage Bootstrap de l'outil d'origine (pages admin). */
export function PasswordForm({ next, orig }: { next?: string; orig?: boolean }) {
  const [state, action, pending] = useActionState(changePassword, undefined);
  const hint = "12 caractères minimum, avec une majuscule, une minuscule et un chiffre.";
  if (orig) return (
    <form action={action}>
      {FIELDS.map((f) => (
        <div key={f.name} className="form-group row">
          <label className="col-sm-3 form-control-label" htmlFor={`pw-${f.name}`}>{f.label}</label>
          <div className="col-sm-9"><input id={`pw-${f.name}`} name={f.name} type="password" autoComplete={f.auto} required minLength={f.min} className="form-control" /></div>
        </div>
      ))}
      <div className="form-group row"><div className="col-sm-9 offset-sm-3"><span className="help-block m-b-none">{hint}</span></div></div>
      {state?.error && <div role="alert" className="alert alert-danger">{state.error}</div>}
      {state?.ok && <div role="status" className="alert alert-success">{state.ok}{next && <> <Link href={next}>Continuer</Link></>}</div>}
      <div className="modal-footer"><button type="submit" disabled={pending} className="btn danger p-x-md">{pending ? "Enregistrement…" : "Enregistrer"}</button></div>
    </form>
  );
  return (
    <form action={action} className="mt-6 max-w-[420px] space-y-4">
      {FIELDS.map((f) => (
        <label key={f.name} className="block">{f.label}<input name={f.name} type="password" autoComplete={f.auto} required minLength={f.min} className="input mt-1 w-full" /></label>
      ))}
      <p className="text-[12px] text-gray-500">{hint}</p>
      {state?.error && <p role="alert" className="text-red">{state.error}</p>}
      {state?.ok && <p className="text-[#2e7d32]">{state.ok}{next && <> <Link href={next} className="font-semibold underline">Continuer</Link></>}</p>}
      <button disabled={pending} className="btn-solid">{pending ? "Enregistrement…" : "Enregistrer"}</button>
    </form>
  );
}
