"use client";
import { useActionState, useRef } from "react";
import { FaUpload } from "react-icons/fa";
import { importRef, type ImportState } from "./actions";

export function RefImport({ slug, label }: { slug: string; label: string }) {
  const [state, action, pending] = useActionState<ImportState, FormData>(importRef.bind(null, slug), undefined);
  const form = useRef<HTMLFormElement>(null);
  return (
    <form ref={form} action={action} className="inline-flex flex-col items-end">
      <label className="flex cursor-pointer items-center gap-2 hover:underline">
        <FaUpload className="text-gray-500" /> {pending ? "Import en cours…" : label}
        <input type="file" name="file" accept=".csv,text/csv" className="hidden" onChange={() => form.current?.requestSubmit()} />
      </label>
      {state?.error && <span role="alert" className="mt-1 text-[13px] text-red">{state.error}</span>}
      {state?.ok && <span className="mt-1 text-[13px] text-[#16775f]">{state.ok}</span>}
      {!!state?.details?.length && <ul className="mt-1 max-w-[520px] text-right text-[12px] text-red">{state.details.map((d) => <li key={d}>{d}</li>)}</ul>}
    </form>
  );
}
