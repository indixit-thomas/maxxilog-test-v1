"use client";
import { useActionState } from "react";
import Link from "next/link";
import { login } from "@/lib/auth-actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <form action={action} className="mt-6 space-y-4 text-[14px]">
      <label className="block">Email
        <input name="email" type="email" autoComplete="username" required className="input mt-1 w-full" />
      </label>
      <label className="block">Mot de passe
        <input name="password" type="password" autoComplete="current-password" required className="input mt-1 w-full" />
      </label>
      {state?.error && <p role="alert" className="text-red">{state.error}</p>}
      <button disabled={pending} className="btn-solid w-full justify-center disabled:opacity-60">{pending ? "Connexion…" : "Se connecter"}</button>
      <p className="text-center text-[13px]"><Link href="/mot-de-passe-oublie" className="text-brand underline">Mot de passe oublié ?</Link></p>
    </form>
  );
}
