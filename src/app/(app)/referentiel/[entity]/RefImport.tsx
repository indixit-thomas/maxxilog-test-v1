"use client";
import { useActionState, useRef } from "react";
import { importRef, type ImportState } from "./actions";

/** Lien « Import - Mise à jour … » d'origine : choix du fichier CSV puis envoi immédiat. */
export function RefImport({ slug, label }: { slug: string; label: string }) {
  const [state, action, pending] = useActionState<ImportState, FormData>(importRef.bind(null, slug), undefined);
  const form = useRef<HTMLFormElement>(null);
  return (
    <form ref={form} action={action} style={{ display: "inline" }}>
      <label style={{ cursor: "pointer", marginBottom: 0 }}>
        <i className="fa fa-fw fa-upload text-muted text-md m-l" /> <span>{pending ? "Import en cours…" : label}</span>
        <input type="file" name="file" accept=".csv,text/csv" hidden onChange={() => form.current?.requestSubmit()} />
      </label>
      {state?.error && <span role="alert" className="d-block text-danger">{state.error}</span>}
      {state?.ok && <span className="d-block text-success">{state.ok}</span>}
      {!!state?.details?.length && <ul className="list-unstyled text-danger">{state.details.map((d) => <li key={d}>{d}</li>)}</ul>}
    </form>
  );
}
