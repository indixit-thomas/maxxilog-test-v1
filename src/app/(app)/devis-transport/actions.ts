"use server";
import { refresh } from "next/cache";
import { upsertDevis } from "@/lib/devis";

export type ImportState = { error?: string; ok?: string } | undefined;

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
  for (const [i, line] of lines.entries()) {
    const cols = line.split(";").map((c) => c.replace(/^"|"$/g, ""));
    if (i === 0 && !/^\d/.test(cols[0])) continue; // ligne d'en-tête
    const prices = cols.slice(2, 6).map(price);
    if (!cols[0] || prices.some((p) => Number.isNaN(p))) return { error: `Ligne ${i + 1} : valeur invalide.` };
    rows.push({ code: cols[0].trim(), prices });
  }
  if (!rows.length) return { error: "Aucune ligne à importer." };
  const r = await upsertDevis(rows);
  refresh();
  return { ok: `${r.updated} magasin(s) mis à jour.${r.unknown.length ? ` Codes inconnus ignorés : ${r.unknown.slice(0, 10).join(", ")}${r.unknown.length > 10 ? "…" : ""}.` : ""}` };
}
