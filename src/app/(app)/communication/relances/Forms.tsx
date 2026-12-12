"use client";
import { useActionState, useState, useTransition } from "react";
import { runRemindersNow, saveReminderSetting } from "@/lib/communication-actions";

export function SettingForm({ packId, enabled, days, sms }: { packId: number; enabled: boolean; days: string; sms: boolean }) {
  const [state, action, pending] = useActionState(saveReminderSetting, undefined);
  return (
    <form action={action} className="flex flex-wrap items-center gap-5 text-[14px]">
      <input type="hidden" name="pack" value={packId} />
      <label className="flex items-center gap-2"><input type="checkbox" name="actif" defaultChecked={enabled} /> Relances automatiques actives</label>
      <label className="flex items-center gap-2">Jours avant chaque date butoir
        <input name="jours" defaultValue={days} className="input w-[140px]" aria-describedby={`aide-${packId}`} />
      </label>
      <label className="flex items-center gap-2"><input type="checkbox" name="sms" defaultChecked={sms} /> Aussi par SMS</label>
      <button disabled={pending} className="rounded border border-brand px-4 py-1.5 text-brand disabled:opacity-50">{pending ? "…" : "Enregistrer"}</button>
      <span id={`aide-${packId}`} className="text-[12px] text-gray-500">Exemple : 10, 5, 1</span>
      {state?.error && <span role="alert" className="text-red">{state.error}</span>}
      {state?.ok && <span role="status" className="text-green-700">{state.ok}</span>}
    </form>
  );
}

export function RunNow() {
  const [msg, setMsg] = useState<string>();
  const [pending, start] = useTransition();
  return (
    <div className="flex flex-wrap items-center gap-4 border-t px-5 py-4 text-[14px]">
      <button disabled={pending} className="btn-solid disabled:opacity-60"
        onClick={() => { if (confirm("Envoyer maintenant les relances prévues aujourd'hui ?")) start(async () => setMsg(await runRemindersNow())); }}>
        {pending ? "Envoi en cours…" : "Envoyer maintenant les relances du jour"}
      </button>
      <span className="text-gray-600">Sans risque de doublon : ce qui est déjà parti aujourd&apos;hui n&apos;est pas renvoyé.</span>
      {msg && <p role="status" className="w-full bg-green-50 p-3 text-green-800">{msg}</p>}
    </div>
  );
}
