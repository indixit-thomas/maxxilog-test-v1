"use server";
import { refresh } from "next/cache";
import { upsertDevis } from "@/lib/devis";

export type ImportState = { error?: string; report?: { nbLine: number; success: number; error: number; lineError: string[] } } | undefined;

const price = (v: string | undefined) => {
  const s = (v ?? "").trim().replace(/\s/g, "").replace(",", ".");
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 ? n : NaN;
};

/** Import d'un fichier CSV (séparateur « ; ») : Code Mag ; Nom Mag ; Tarif 1 ; Tarif 2 ; Tarif 3 ; Tarif 4 et plus. */
export async function importDevis(_: ImportState, form: FormData): Promise<ImportState> {
  const file = form.get("file");
  if (!(file instanceof File) || !file.size) return { error: "Choisissez un fichier CSV." };
  if (file.size > 2_000_000) return { error: "Fichier trop volumineux (2 Mo maximum)." };
  const text = (await file.text()).replace(/^﻿/, "");
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  const rows: { code: string; prices: (number | null)[] }[] = [];
  const lineError: string[] = [];
  let nbLine = 0;
  for (const [i, line] of lines.entries()) {
    const cols = line.split(";").map((c) => c.replace(/^"|"$/g, ""));
    if (i === 0 && !/^\d/.test(cols[0])) continue; // ligne d'en-tête
    nbLine++;
    const prices = cols.slice(2, 6).map(price);
    if (!cols[0]?.trim() || prices.some((p) => Number.isNaN(p))) { lineError.push(`Ligne ${i + 1} : valeur invalide`); continue; }
    rows.push({ code: cols[0].trim(), prices });
  }
  const r = rows.length ? await upsertDevis(rows) : { updated: 0, unknown: [] as string[] };
  for (const code of r.unknown) lineError.push(`Code magasin inconnu : ${code}`);
  refresh();
  return { report: { nbLine, success: r.updated, error: lineError.length, lineError } };
}
