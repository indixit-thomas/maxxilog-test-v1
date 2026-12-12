"use client";
import { useActionState, useRef } from "react";
import { FaUpload } from "react-icons/fa";
import { importDevis, type ImportState } from "./actions";

export function ImportForm() {
  const [state, action, pending] = useActionState<ImportState, FormData>(importDevis, undefined);
  const form = useRef<HTMLFormElement>(null);
  return (
    <form ref={form} action={action} className="inline-flex flex-col items-end">
      <label className="flex cursor-pointer items-center gap-2 hover:underline">
        <FaUpload /> {pending ? "Import en cours…" : "Import - Mise à jour des devis transport"}
        <input type="file" name="file" accept=".csv,text/csv" className="hidden" onChange={() => form.current?.requestSubmit()} />
      </label>
      {state?.error && <span className="mt-1 text-[13px] text-red">{state.error}</span>}
      {state?.ok && <span className="mt-1 text-[13px] text-[#16775f]">{state.ok}</span>}
    </form>
  );
}
