"use client";
import Link from "next/link";
import { useActionState } from "react";
import type { Field } from "@/lib/referentiel";
import { saveRef, type RefState } from "../actions";

type Opt = { id: number | string; label: string };

/** Formulaire du référentiel, au balisage Bootstrap des formulaires d'origine (form-group row, libellé col-sm-3). */
export function RefForm({ slug, id, fields, initial, options }: {
  slug: string; id: number | null; fields: Field[]; initial: Record<string, string | number | boolean | null>;
  options: Record<string, Opt[]>;
}) {
  const [state, action, pending] = useActionState<RefState, FormData>(saveRef.bind(null, slug, id), undefined);
  const val = (f: Field) => state?.values ? state.values[f.name] ?? "" : initial[f.name] ?? "";
  return (
    <form key={state?.at ?? 0} action={action}>
      {state?.error && <div role="alert" className="alert alert-danger">{state.error}</div>}
      {fields.map((f) => {
        const v = val(f), fid = `ref-${f.name}`;
        return (
          <div key={f.name} className="form-group row">
            <label className="col-sm-3 form-control-label" htmlFor={fid}>{f.label}{f.required && " *"}</label>
            <div className={`col-sm-9 ${f.type === "bool" ? "text-left" : ""}`}>
              {f.type === "bool" ? (
                <input id={fid} type="checkbox" name={f.name} className="has-value" defaultChecked={state?.values ? v === "on" : !!v} />
              ) : f.type === "textarea" ? (
                <textarea id={fid} name={f.name} defaultValue={String(v)} rows={3} className="form-control" />
              ) : f.type === "select" ? (
                <select id={fid} name={f.name} defaultValue={String(v)} required={f.required} className="form-control">
                  <option value="" />
                  {(f.choices ?? options[f.options!] ?? []).map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
                </select>
              ) : (
                <input id={fid} name={f.name} type={f.type === "email" ? "email" : "text"} defaultValue={String(v)} required={f.required}
                  className="form-control" style={f.name === "code" ? { textTransform: "uppercase" } : undefined} />
              )}
              {f.help && <span className="help-block m-b-none">{f.help}</span>}
            </div>
          </div>
        );
      })}
      <div className="modal-footer">
        <Link href={`/referentiel/${slug}`}><button className="btn dark-white p-x-md" type="button">Annuler</button></Link>
        <button type="submit" disabled={pending} className="danger p-x-md btn">{pending ? "Enregistrement…" : "Enregistrer"}</button>
      </div>
    </form>
  );
}
