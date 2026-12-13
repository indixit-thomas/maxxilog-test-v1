"use client";
import Link from "next/link";
import { useActionState } from "react";
import type { Field } from "@/lib/referentiel";
import { saveRef, type RefState } from "./actions";

type Opt = { id: number | string; label: string };

export function RefForm({ slug, id, fields, initial, options }: {
  slug: string; id: number | null; fields: Field[]; initial: Record<string, string | number | boolean | null>;
  options: Record<string, Opt[]>;
}) {
  const [state, action, pending] = useActionState<RefState, FormData>(saveRef.bind(null, slug, id), undefined);
  const val = (f: Field) => state?.values ? state.values[f.name] ?? "" : initial[f.name] ?? "";
  return (
    <form key={state?.at ?? 0} action={action} className="grid max-w-[900px] grid-cols-1 gap-5 px-8 py-8 text-[14px] md:grid-cols-2">
      {fields.map((f) => {
        const v = val(f);
        if (f.type === "bool") return (
          <label key={f.name} className="flex items-center gap-3 md:col-span-2">
            <input type="checkbox" name={f.name} defaultChecked={state?.values ? v === "on" : !!v} className="h-4 w-4" /> {f.label}
          </label>
        );
        const wide = f.type === "textarea";
        return (
          <label key={f.name} className={`block ${wide ? "md:col-span-2" : ""}`}>
            {f.label}{f.required && <span className="text-red"> *</span>}
            {f.type === "textarea" ? (
              <textarea name={f.name} defaultValue={String(v)} rows={3} className="input mt-1 w-full" />
            ) : f.type === "select" ? (
              <select name={f.name} defaultValue={String(v)} required={f.required} className="input mt-1 w-full">
                <option value="">— Choisir —</option>
                {(f.choices ?? options[f.options!] ?? []).map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
              </select>
            ) : (
              <input name={f.name} type={f.type === "email" ? "email" : "text"} defaultValue={String(v)} required={f.required}
                className={`input mt-1 w-full ${f.name === "code" ? "uppercase" : ""}`} />
            )}
          </label>
        );
      })}
      {state?.error && <p role="alert" className="bg-red/10 px-4 py-3 text-red md:col-span-2">{state.error}</p>}
      <div className="flex items-center justify-end gap-8 border-t border-gray-100 pt-6 md:col-span-2">
        <Link href={`/referentiel/${slug}`}>Annuler</Link>
        <button disabled={pending} className="rounded-full bg-red px-8 py-3 text-white disabled:opacity-60">{pending ? "Enregistrement…" : "Enregistrer"}</button>
      </div>
    </form>
  );
}
