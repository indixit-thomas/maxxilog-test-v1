"use client";
import Link from "next/link";
import { useActionState } from "react";
import { changePassword } from "@/lib/auth-actions";

export function PasswordForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(changePassword, undefined);
  return (
    <form action={action} className="mt-6 max-w-[420px] space-y-4">
      <label className="block">Mot de passe actuel<input name="current" type="password" autoComplete="current-password" required className="input mt-1 w-full" /></label>
      <label className="block">Nouveau mot de passe<input name="next" type="password" autoComplete="new-password" required minLength={12} className="input mt-1 w-full" /></label>
      <label className="block">Confirmer<input name="confirm" type="password" autoComplete="new-password" required className="input mt-1 w-full" /></label>
      <p className="text-[12px] text-gray-500">12 caractères minimum, avec une majuscule, une minuscule et un chiffre.</p>
      {state?.error && <p role="alert" className="text-red">{state.error}</p>}
      {state?.ok && <p className="text-[#2e7d32]">{state.ok}{next && <> <Link href={next} className="font-semibold underline">Continuer</Link></>}</p>}
      <button disabled={pending} className="btn-solid">{pending ? "Enregistrement…" : "Enregistrer"}</button>
    </form>
  );
}
