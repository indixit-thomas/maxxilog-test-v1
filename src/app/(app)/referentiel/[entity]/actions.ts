"use server";
import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { getEntity, importRows, saveRow } from "@/lib/referentiel";
import { parseCsv } from "@/lib/csv";

export type RefState = { error?: string; values?: Record<string, string>; at?: number } | undefined;

export async function saveRef(slug: string, id: number | null, _: RefState, form: FormData): Promise<RefState> {
  const e = getEntity(slug);
  if (!e) return { error: "Écran inconnu." };
  const values = Object.fromEntries(e.fields.map((f) => [f.name, String(form.get(f.name) ?? "")]));
  const err = await saveRow(e, id, values);
  if (err) return { error: err, values, at: Date.now() }; // « at » : recrée le formulaire avec les valeurs saisies
  redirect(`/referentiel/${slug}`);
}

export type ImportState = { error?: string; ok?: string; details?: string[] } | undefined;

export async function importRef(slug: string, _: ImportState, form: FormData): Promise<ImportState> {
  const e = getEntity(slug);
  if (!e) return { error: "Écran inconnu." };
  const file = form.get("file");
  if (!(file instanceof File) || !file.size) return { error: "Choisissez un fichier CSV." };
  if (file.size > 5_000_000) return { error: "Fichier trop volumineux (5 Mo maximum)." };
  const table = parseCsv(await file.text());
  if (table.length < 2) return { error: "Le fichier ne contient aucune ligne." };
  const r = await importRows(e, table);
  if ("error" in r) return { error: r.error };
  refresh();
  return {
    ok: `${r.updated} ligne(s) mise(s) à jour, ${r.created} créée(s)${r.errors.length ? `, ${r.errors.length} en erreur` : ""}.`,
    details: r.errors.slice(0, 15),
  };
}
