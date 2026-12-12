"use client";
import { useActionState } from "react";
import { sendTestMessage } from "@/lib/communication-actions";

export function TestForm() {
  const [state, action, pending] = useActionState(sendTestMessage, undefined);
  return (
    <form action={action} className="flex flex-wrap items-end gap-4 p-5 text-[14px]">
      <label className="block">Adresse e-mail<input name="email" type="email" className="input mt-1 w-[280px]" /></label>
      <label className="block">Portable<input name="phone" className="input mt-1 w-[180px]" placeholder="06 12 34 56 78" /></label>
      <button disabled={pending} className="btn-solid disabled:opacity-60">{pending ? "Envoi…" : "Envoyer"}</button>
      {state?.error && <p role="alert" className="w-full text-red">{state.error}</p>}
      {state?.ok && <p role="status" className="w-full bg-green-50 p-3 text-green-800">{state.ok}</p>}
    </form>
  );
}
