"use client";
import Link from "next/link";
import { useActionState } from "react";
import { RichText } from "@/components/RichText";
import { saveNews, type NewsState } from "./actions";

type Init = { title: string; content: string; start_at: string; end_at: string; roles: string[]; is_promoted: boolean; is_urgent: boolean };

export function NewsForm({ id, init, audiences }: { id: number | null; init: Init; audiences: readonly { id: string; label: string }[] }) {
  const [state, action, pending] = useActionState<NewsState, FormData>(saveNews.bind(null, id), undefined);
  return (
    <form action={action} className="space-y-5 px-8 py-8 text-[14px]">
      <label className="block">Titre<span className="text-red"> *</span>
        <input name="title" defaultValue={init.title} required maxLength={255} className="input mt-1 w-full" /></label>
      <div><span className="block">Message<span className="text-red"> *</span></span><RichText name="content" defaultValue={init.content} /></div>
      <div className="flex flex-wrap gap-8">
        <label className="block">Début d&apos;affichage<span className="text-red"> *</span>
          <input type="date" name="start_at" defaultValue={init.start_at} required className="input mt-1 block" /></label>
        <label className="block">Fin d&apos;affichage<span className="text-red"> *</span>
          <input type="date" name="end_at" defaultValue={init.end_at} required className="input mt-1 block" /></label>
      </div>
      <fieldset><legend>Public cible<span className="text-red"> *</span></legend>
        <div className="mt-2 flex flex-wrap gap-6">{audiences.map((a) => (
          <label key={a.id} className="flex items-center gap-2"><input type="checkbox" name={`aud_${a.id}`} defaultChecked={init.roles.includes(a.id)} /> {a.label}</label>))}</div>
      </fieldset>
      <label className="flex items-center gap-2"><input type="checkbox" name="is_promoted" defaultChecked={init.is_promoted} /> À la une (s&apos;ouvre en fenêtre à l&apos;arrivée sur l&apos;accueil)</label>
      <label className="flex items-center gap-2"><input type="checkbox" name="is_urgent" defaultChecked={init.is_urgent} /> Urgente (affichée en rouge)</label>
      {state?.error && <p role="alert" className="bg-red/10 px-4 py-3 text-red">{state.error}</p>}
      <div className="flex items-center justify-end gap-8 border-t border-gray-100 pt-6">
        <Link href="/communication/actualites">Annuler</Link>
        <button disabled={pending} className="rounded-full bg-red px-8 py-3 text-white disabled:opacity-60">{pending ? "Enregistrement…" : "Enregistrer"}</button>
      </div>
    </form>
  );
}

export function DeleteNews({ id, action }: { id: number; action: (id: number) => Promise<void> }) {
  return (
    <button className="text-gray-500 hover:text-red" title="Supprimer" aria-label="Supprimer"
      onClick={async () => { if (confirm("Supprimer cette actualité ?")) await action(id); }}>Supprimer</button>
  );
}
