"use client";
import { useActionState } from "react";
import { importCampaign, type CampImportState } from "./actions";

type T = { id: string; label: string; cols: readonly string[] };
const sample = (t: T) => `data:text/csv;charset=utf-8,${encodeURIComponent(t.cols.join(";") + "\n" + (t.id === "primaryArea" ? "M0001;MEDIAPOST;1500" : "M0001;2000") + "\n")}`;

export function ImportForm({ types, ops }: { types: T[]; ops: { id: number; label: string }[] }) {
  const [state, action, pending] = useActionState<CampImportState, FormData>(importCampaign, undefined);
  return (
    <form action={action} className="space-y-5 px-8 py-8 text-[14px]">
      <div className="grid gap-5 md:grid-cols-2">
        <label className="block">Type d&apos;import<span className="text-red"> *</span>
          <select name="type" required className="input mt-1 w-full" defaultValue=""><option value="">— Choisir —</option>{types.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}</select></label>
        <label className="block">Opération<span className="text-red"> *</span>
          <select name="operation" required className="input mt-1 w-full" defaultValue=""><option value="">— Choisir —</option>{ops.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}</select></label>
      </div>
      <label className="block">Fichier CSV (séparateur « ; »)<span className="text-red"> *</span>
        <input type="file" name="file" accept=".csv,text/csv" required className="mt-1 block" /></label>
      <p className="text-[13px] text-gray-600">Fichiers modèles :{" "}
        {types.map((t, i) => <span key={t.id}>{i ? " · " : ""}<a className="text-brand underline" download={`modele-${t.id}.csv`} href={sample(t)}>{t.label}</a> ({t.cols.join(" ; ")})</span>)}
      </p>
      <button disabled={pending} className="btn-solid disabled:opacity-60">{pending ? "Import en cours…" : "Importer"}</button>
      {state?.error && <p role="alert" className="bg-red/10 px-4 py-3 text-red">{state.error}</p>}
      {state?.report && (
        <div role="status" className="bg-green-50 p-4 text-green-900">
          <p className="font-semibold">Import des {state.name} terminé : {state.report.nbLine} ligne(s), {state.report.success} importée(s), {state.report.error} en erreur.</p>
          {!!state.report.lines.length && <ul className="mt-2 list-disc pl-6 text-red">{state.report.lines.slice(0, 50).map((l, i) => <li key={i}>{l}</li>)}</ul>}
        </div>
      )}
    </form>
  );
}
