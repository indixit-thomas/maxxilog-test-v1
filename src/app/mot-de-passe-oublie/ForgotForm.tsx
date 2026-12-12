"use client";
import { useActionState } from "react";
import { requestReset } from "@/lib/password-actions";

export function ForgotForm() {
  const [state, action, pending] = useActionState(requestReset, undefined);
  if (state?.ok) return <p role="status" className="mt-6 bg-green-50 p-3 text-[14px] text-green-800">{state.ok}</p>;
  return (
    <form action={action} className="mt-6 space-y-4 text-[14px]">
      <label className="block">Email
        <input name="email" type="email" autoComplete="username" required className="input mt-1 w-full" />
      </label>
      {state?.error && <p role="alert" className="text-red">{state.error}</p>}
      <button disabled={pending} className="btn-solid w-full justify-center disabled:opacity-60">{pending ? "Envoi…" : "Recevoir le lien"}</button>
    </form>
  );
}
