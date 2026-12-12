"use client";
import { useActionState, useState } from "react";
import { savePrefs, type PrefState } from "./actions";

export function Tabs({ tabs }: { tabs: { key: string; label: string; content: React.ReactNode }[] }) {
  const [cur, setCur] = useState(tabs[0].key);
  return (
    <div>
      <div className="flex flex-wrap border-b border-gray-200 px-4">
        {tabs.map((t) => (
          <button key={t.key} type="button" onClick={() => setCur(t.key)}
            className={`px-4 py-3 text-[15px] ${cur === t.key ? "border-b-2 border-brand font-semibold text-brand" : "text-gray-600"}`}>{t.label}</button>
        ))}
      </div>
      <div className="p-5">{tabs.find((t) => t.key === cur)?.content}</div>
    </div>
  );
}

export function PrefsForm({ mail, sms, isSub, substitute }: { mail: boolean; sms: boolean; isSub: boolean; substitute: string }) {
  const [state, action, pending] = useActionState<PrefState, FormData>(savePrefs, undefined);
  const [sub, setSub] = useState(isSub);
  return (
    <form action={action} className="mt-6 space-y-3 text-[14px]">
      <p className="font-semibold">Préférences de communication (au moins une)</p>
      <label className="flex items-center gap-3"><input type="checkbox" name="accept_email" defaultChecked={mail} className="h-4 w-4" /> Recevoir les informations par mail</label>
      <label className="flex items-center gap-3"><input type="checkbox" name="accept_sms" defaultChecked={sms} className="h-4 w-4" /> Recevoir les informations par SMS</label>
      <p className="pt-3 font-semibold">Informations de délégation</p>
      <label className="flex items-center gap-3"><input type="checkbox" name="is_substitute" checked={sub} onChange={(e) => setSub(e.target.checked)} className="h-4 w-4" /> Je délègue la réception des emails</label>
      {sub && <textarea name="substitute" defaultValue={substitute} rows={3} className="input block w-full max-w-[520px]" placeholder="Une adresse email par ligne" />}
      <button className="btn-solid px-6 py-2" disabled={pending}>{pending ? "Enregistrement…" : "Enregistrer"}</button>
      {state?.error && <p className="text-red">{state.error}</p>}
      {state?.ok && <p className="text-[#16775f]">{state.ok}</p>}
    </form>
  );
}
