"use client";
import { useActionState, useState, useTransition } from "react";
import { FaCheck, FaMinus, FaTrash } from "react-icons/fa";
import { manageAlerts, runRemindersNow, saveReminderSetting } from "@/lib/communication-actions";
import type { QueueRow } from "@/lib/relances";

export function SettingForm({ packId, enabled, days }: { packId: number; enabled: boolean; days: string }) {
  const [state, action, pending] = useActionState(saveReminderSetting, undefined);
  return (
    <form action={action} className="flex flex-wrap items-center gap-5 text-[14px]">
      <input type="hidden" name="pack" value={packId} />
      <label className="flex items-center gap-2"><input type="checkbox" name="actif" defaultChecked={enabled} /> Relances automatiques actives</label>
      <label className="flex items-center gap-2">Jours avant chaque date butoir
        <input name="jours" defaultValue={days} className="input w-[140px]" aria-describedby={`aide-${packId}`} />
      </label>
      <button disabled={pending} className="rounded border border-brand px-4 py-1.5 text-brand disabled:opacity-50">{pending ? "…" : "Enregistrer"}</button>
      <span id={`aide-${packId}`} className="text-[12px] text-gray-500">Outil d&apos;origine : 15, 10, 5</span>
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
        onClick={() => { if (confirm("Préparer les relances à venir et envoyer maintenant les relances autorisées du jour ?")) start(async () => setMsg(await runRemindersNow())); }}>
        {pending ? "Traitement en cours…" : "Lancer maintenant le passage de 10 h / 17 h"}
      </button>
      <span className="text-gray-600">Sans risque de doublon : une relance envoyée est retirée de la file.</span>
      {msg && <p role="status" className="w-full bg-green-50 p-3 text-green-800">{msg}</p>}
    </div>
  );
}

const CANAL: Record<number, string> = { 1: "E-mail", 2: "SMS", 3: "SMS + e-mail" };

export function QueueTable({ rows }: { rows: QueueRow[] }) {
  const [msg, setMsg] = useState<string>();
  const [pending, start] = useTransition();
  const act = (ids: number[], action: "autoriser" | "retirer" | "supprimer") => {
    if (action === "supprimer" && !confirm(ids.length > 1 ? `Supprimer ces ${ids.length} relances ?` : "Supprimer cette relance ?")) return;
    start(async () => setMsg(await manageAlerts(ids, action)));
  };
  if (!rows.length) return <p className="p-5 text-gray-600">Plus aucune relance pour ce filtre.</p>;
  const all = rows.map((r) => Number(r.id));
  return (
    <>
      <div className="flex flex-wrap justify-end gap-3 px-5 pt-4">
        <button disabled={pending} onClick={() => act(rows.filter((r) => !r.is_allowed).map((r) => Number(r.id)), "autoriser")}
          className="rounded bg-green-600 px-4 py-2 text-white disabled:opacity-50">Autoriser toutes les relances</button>
        <button disabled={pending} onClick={() => act(all, "supprimer")} className="rounded bg-red px-4 py-2 text-white disabled:opacity-50">Supprimer toutes les relances</button>
      </div>
      {msg && <p role="status" className="mx-5 mt-3 bg-green-50 p-3 text-[14px] text-green-800">{msg}</p>}
      <table className="mt-3 w-full text-[14px]">
        <thead><tr className="bg-[#eef2f9] text-left"><th className="p-3">Adhérent</th><th className="p-3">Magasins</th><th className="p-3">Canal</th><th className="p-3">État</th><th className="p-3 text-center">Actions</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-t align-top">
              <td className="p-3">{r.adherent}{r.text_specific ? <p className="mt-1 text-[12px] text-gray-600">« {r.text_specific} »</p> : null}</td>
              <td className="p-3">{r.stores}</td>
              <td className="p-3">{CANAL[Number(r.type_com)] ?? "—"}</td>
              <td className="p-3">{r.is_forced ? <span className="text-red">Échec, nouvel essai prévu</span> : r.is_allowed ? <span className="text-green-700">Autorisée</span> : <span className="text-amber-700">À autoriser</span>}</td>
              <td className="p-3">
                <span className="flex justify-center gap-4 text-[18px]">
                  {r.is_allowed
                    ? <button disabled={pending} onClick={() => act([Number(r.id)], "retirer")} title="Retirer l'autorisation" aria-label="Retirer l'autorisation" className="text-red"><FaMinus /></button>
                    : <button disabled={pending} onClick={() => act([Number(r.id)], "autoriser")} title="Autoriser" aria-label="Autoriser" className="text-green-600"><FaCheck /></button>}
                  <button disabled={pending} onClick={() => act([Number(r.id)], "supprimer")} title="Supprimer" aria-label="Supprimer" className="text-gray-500"><FaTrash /></button>
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
