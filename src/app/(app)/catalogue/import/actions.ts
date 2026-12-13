"use server";
import { refresh } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { parseCsv } from "@/lib/csv";
import { q } from "@/lib/jc";
import { checkVisual, storeVisual } from "@/lib/visuals";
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

/** Import d'un visuel de l'historique : accepté seulement si une opération porte ce nom de fichier (jc.operations.image). */
export async function importVisual(form: FormData): Promise<{ name: string; ok: boolean; msg: string }> {
  await requireAdmin();
  const f = form.get("file");
  if (!(f instanceof File) || !f.size) return { name: "?", ok: false, msg: "fichier vide" };
  const bad = checkVisual(f);
  if (bad) return { name: f.name, ok: false, msg: bad.replace(`${f.name} : `, "") };
  const ops = await q<{ n: number }>(`select count(*)::int n from jc.operations where image = $1`, [f.name]);
  if (!ops[0]?.n) return { name: f.name, ok: false, msg: "aucune opération n'utilise ce fichier" };
  await storeVisual(f.name, f);
  return { name: f.name, ok: true, msg: `${ops[0].n} opération${ops[0].n > 1 ? "s" : ""}` };
}
