"use client";
import { useActionState } from "react";
import { createAccount, resetAccount } from "@/lib/auth-actions";

export function CreateForm() {
  const [state, action, pending] = useActionState(createAccount, undefined);
  return (
    <form action={action} className="flex flex-wrap items-end gap-4 p-6 text-[14px]">
      <label>Nom<input name="nom" required className="input mt-1 block" /></label>
      <label>Prénom<input name="prenom" className="input mt-1 block" /></label>
      <label>Email<input name="email" type="email" required className="input mt-1 block w-[260px]" /></label>
      <input type="hidden" name="role" value="admin" /><p className="w-full text-[12px] text-gray-500">Ce formulaire crée un compte administrateur. Pour un adhérent : Utilisateurs → Adhérents → fiche de l&apos;adhérent → « Créer l&apos;accès ».</p>
      <button disabled={pending} className="btn-solid py-2">Créer</button>
      {state?.error && <p role="alert" className="w-full text-red">{state.error}</p>}
      {state?.ok && <p className="w-full bg-[#e8f5e9] p-3 font-medium">{state.ok}</p>}
    </form>
  );
}

export function ResetButton({ id }: { id: number }) {
  const [state, action, pending] = useActionState(resetAccount, undefined);
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      <button disabled={pending} className="text-brand underline">Réinitialiser le mot de passe</button>
      {state?.ok && <p className="mt-1 bg-[#e8f5e9] p-2 text-[12px]">{state.ok}</p>}
    </form>
  );
}
