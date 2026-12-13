"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import { importDevis, type ImportState } from "./actions";

/** Écran « Importation des devis transport » de l'original, avec son rapport d'importation. */
export function ImportForm() {
  const [state, action, pending] = useActionState<ImportState, FormData>(importDevis, undefined);
  const [closed, setClosed] = useState<ImportState>();
  const r = state?.report;
  return (
    <>
      {r && closed !== state && (
        <div className="row justify-content-md-center m-2">
          <div className="col-md-10">
            <div className="alert alert-info alert-dismissible" role="status">
              <button type="button" className="close" onClick={() => setClosed(state)}><span aria-hidden="true">×</span><span className="sr-only">Fermer</span></button>
              <div className="box-header"><h3>Rapport d&apos;importation des devis transport</h3></div>
              <div className="box-body b-t">
                <p className="m-a-0"><strong>{r.nbLine}</strong> ligne(s) présente(s) dans le fichier CSV d&apos;importation</p>
                <p className="m-a-0"><strong>{r.success}</strong> devis transport importé(s) ou mis à jour</p>
                <p className="m-a-0"><strong>{r.error}</strong> devis transport en erreur</p>
                {r.error > 0 && <><p className="m-a-0">Ligne(s) en erreur</p><ul>{r.lineError.map((l, i) => <li key={i}>{l}</li>)}</ul></>}
              </div>
            </div>
          </div>
        </div>
      )}
      <div className="box-body">
        <form action={action}>
          {state?.error && <div role="alert" className="alert alert-danger">{state.error}</div>}
          <div className="form-group row">
            <label className="col-sm-3 form-control-label" htmlFor="devis-file">Fichier devis transport</label>
            <div className="col-sm-9 form-group"><input id="devis-file" type="file" name="file" accept=".csv,text/csv" required className="form-control" /></div>
          </div>
          <div className="form-group row">
            <Link href="/devis-transport"><button className="btn dark-white p-x-md" type="button">Retour</button></Link>
            <button className="btn danger p-x-md" type="submit" disabled={pending}>{pending ? "Importation…" : "Importation"}</button>
          </div>
        </form>
      </div>
    </>
  );
}
