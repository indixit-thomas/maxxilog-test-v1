"use client";
import Link from "next/link";
import { useActionState } from "react";
import { Alert } from "@/components/orig/Flash";
import { importCampaign, type CampImportState } from "./actions";

type T = { id: string; label: string; cols: readonly string[] };
// Libellés d'origine (ImportType) : Zone primaire, Engagement, Affectation.
const LABELS: Record<string, string> = { primaryArea: "Zone primaire", engagement: "Engagement", assignment: "Affectation" };
const sample = (t: T) => `data:text/csv;charset=utf-8,${encodeURIComponent(t.cols.join(";") + "\n" + (t.id === "primaryArea" ? "M0001;MEDIAPOST;1500" : "M0001;2000") + "\n")}`;

export function ImportForm({ types, ops }: { types: T[]; ops: { id: number; label: string }[] }) {
  const [state, action, pending] = useActionState<CampImportState, FormData>(importCampaign, undefined);
  return (
    <>
      {state?.report && (
        <div className="row justify-content-md-center m-2"><div className="col-md-10">
          <div className="alert alert-info" role="status">
            <div className="box-header"><h3>Rapport d&apos;importation des {state.name}</h3></div>
            <div className="box-body b-t">
              <p className="m-a-0"><strong>{state.report.nbLine}</strong> ligne(s) présente(s) dans le fichier CSV d&apos;importation</p>
              <p className="m-a-0"><strong>{state.report.success}</strong> ligne(s) importée(s) ou mise(s) à jour</p>
              <p className="m-a-0"><strong>{state.report.error}</strong> ligne(s) en erreur</p>
              {!!state.report.lines.length && <>
                <p className="m-a-0">Ligne(s) en erreur</p>
                <ul>{state.report.lines.slice(0, 50).map((l, i) => <li key={i}>{l}</li>)}</ul>
              </>}
            </div>
          </div>
        </div></div>
      )}
      {state?.error && <Alert key={state.error} kind="danger">{state.error}</Alert>}
      <form action={action} name="import">
        <div className="form-group row">
          <label className="col-sm-3 form-control-label"><legend className="col-md-12 col-form-label required">Type</legend></label>
          <div className="col-sm-9">
            {types.map((t, i) => (
              <div key={t.id} className="form-check form-check-inline">
                <input type="radio" id={`import_type_${i}`} name="type" required className="form-check-input has-value" value={t.id} />{" "}
                <label className="form-check-label required radio-inline" htmlFor={`import_type_${i}`}>{LABELS[t.id] ?? t.label}</label>
              </div>
            ))}
          </div>
        </div>
        <div className="form-group row">
          <label className="col-sm-3 form-control-label"><label htmlFor="import_operation" className="required">Opération</label></label>
          <div className="col-sm-6">
            <select id="import_operation" name="operation" required className="form-control" defaultValue="">
              <option value="">Choisir une opération</option>
              {ops.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
            </select>
          </div>
        </div>
        <div className="form-group row">
          <label className="col-sm-3 form-control-label"><label htmlFor="import_file" className="required">Fichier csv</label></label>
          <div className="col-sm-6">
            <input type="file" id="import_file" name="file" accept=".csv,text/csv" required className="form-control" />
            <small className="form-text text-muted">Fichier CSV, séparateur « ; », une ligne par magasin. Modèles :{" "}
              {types.map((t, i) => <span key={t.id}>{i ? " · " : ""}<a download={`modele-${t.id}.csv`} href={sample(t)}>{LABELS[t.id] ?? t.label}</a> ({t.cols.join(" ; ")})</span>)}
            </small>
          </div>
        </div>
        <div className="modal-footer">
          <Link href="/catalogue/import"><button className="btn dark-white p-x-md" type="button">Retour</button></Link>
          <button type="submit" className="btn danger p-x-md" disabled={pending}>{pending ? "Import en cours…" : "Enregistrer"}</button>
        </div>
      </form>
    </>
  );
}
