"use server";
import { refresh } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { parseCsv } from "@/lib/csv";
import { IMPORT_TYPES, runImport, type ImportReport, type ImportType } from "@/lib/imports";

export type CampImportState = { error?: string; report?: ImportReport; name?: string; at?: number } | undefined;

export async function importCampaign(_: CampImportState, form: FormData): Promise<CampImportState> {
  await requireAdmin();
  const type = String(form.get("type") ?? "") as ImportType;
  const op = Number(form.get("operation"));
  const file = form.get("file");
  if (!Object.hasOwn(IMPORT_TYPES, type)) return { error: "Choisissez le type d'import.", at: Date.now() };
  if (!Number.isInteger(op) || op <= 0) return { error: "Choisissez l'opération.", at: Date.now() };
  if (!(file instanceof File) || !file.size) return { error: "Choisissez un fichier CSV.", at: Date.now() };
  if (file.size > 5_000_000) return { error: "Fichier trop volumineux (5 Mo maximum).", at: Date.now() };
  const r = await runImport(type, op, parseCsv(await file.text()));
  if ("fatal" in r) return { error: r.fatal, at: Date.now() };
  refresh();
  return { report: r, name: IMPORT_TYPES[type].label.toLowerCase(), at: Date.now() };
}
