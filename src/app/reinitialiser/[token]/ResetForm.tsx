"use client";
import { useActionState } from "react";
import { resetPassword } from "@/lib/password-actions";

export function ResetForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(resetPassword.bind(null, token), undefined);
  return (
    <form action={action} className="mt-6 space-y-4 text-[14px]">
      <p className="text-gray-600">12 caractères minimum, avec une majuscule, une minuscule et un chiffre.</p>
      <label className="block">Nouveau mot de passe
        <input name="password" type="password" autoComplete="new-password" required className="input mt-1 w-full" />
      </label>
      <label className="block">Confirmation
        <input name="confirm" type="password" autoComplete="new-password" required className="input mt-1 w-full" />
      </label>
      {state?.error && <p role="alert" className="text-red">{state.error}</p>}
      <button disabled={pending} className="btn-solid w-full justify-center disabled:opacity-60">{pending ? "Enregistrement…" : "Enregistrer et me connecter"}</button>
    </form>
  );
}
