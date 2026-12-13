"use server";
import { refresh } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { parseCsv } from "@/lib/csv";
import { q, tx } from "@/lib/jc";
import { CHUNK as GUIDE_CHUNK, GUIDE } from "@/lib/guide";

const GUIDE_TMP = `${GUIDE}-envoi`;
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

/** Guide utilisateur PDF, envoyé en morceaux de 3 Mo : écrit sous un nom provisoire, remplacé d'un coup au dernier morceau. */
export async function uploadGuideChunk(form: FormData): Promise<{ ok: boolean; msg?: string }> {
  await requireAdmin();
  const idx = Number(form.get("idx")), total = Number(form.get("total"));
  const chunk = form.get("chunk");
  if (!(chunk instanceof File) || !Number.isInteger(idx) || !Number.isInteger(total) || idx < 0 || idx >= total || total > 40)
    return { ok: false, msg: "Morceau invalide." };
  if (chunk.size > GUIDE_CHUNK) return { ok: false, msg: "Morceau trop gros." };
  if (idx === 0) {
    const head = Buffer.from(await chunk.slice(0, 5).arrayBuffer()).toString("latin1");
    if (head !== "%PDF-") return { ok: false, msg: "Ce fichier n'est pas un PDF." };
    await q(`delete from public.document_chunks where name = $1`, [GUIDE_TMP]);
  }
  await q(`insert into public.document_chunks (name, idx, data) values ($1, $2, $3)`, [GUIDE_TMP, idx, Buffer.from(await chunk.arrayBuffer())]);
  if (idx < total - 1) return { ok: true };
  return tx(async (c) => {
    const { rows } = await c.query(`select count(*)::int n from public.document_chunks where name = $1`, [GUIDE_TMP]);
    if (rows[0].n !== total) return { ok: false, msg: "Envoi incomplet, recommencez." };
    await c.query(`delete from public.document_chunks where name = $1`, [GUIDE]);
    await c.query(`update public.document_chunks set name = $1 where name = $2`, [GUIDE, GUIDE_TMP]);
    refresh();
    return { ok: true };
  });
}
