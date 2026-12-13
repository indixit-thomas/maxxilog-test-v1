import "server-only";
import { q } from "./jc";

// Visuels de couverture des opérations, stockés dans la base (table public.visuals).
// jc.operations.image garde le nom du fichier, comme dans l'outil d'origine.

export const VISUAL_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
export const VISUAL_MAX = 4 * 1024 * 1024;

/** Adresse d'affichage d'un visuel (null si aucun). */
export const visualUrl = (name: string | null | undefined) => (name ? `/visuels/${encodeURIComponent(name)}` : null);

/** Colonne SQL « image » : le nom du visuel seulement s'il est bien stocké (sinon pas d'image cassée). */
export const IMAGE_SQL = (alias = "o") =>
  `(select v.name from public.visuals v where v.name = ${alias}.image) image`;

/** Contrôle d'un fichier envoyé : message d'erreur, ou null s'il est valable. */
export function checkVisual(f: File) {
  if (!VISUAL_TYPES[f.type]) return `${f.name} : format non accepté (JPEG, PNG ou WebP).`;
  if (f.size > VISUAL_MAX) return `${f.name} : fichier trop lourd (4 Mo maximum).`;
  return null;
}

/** Enregistre un visuel sous un nom donné (remplace s'il existe). */
export async function storeVisual(name: string, f: File) {
  await q(`insert into public.visuals (name, mime, data) values ($1, $2, $3)
           on conflict (name) do update set mime = excluded.mime, data = excluded.data, created_at = now()`,
    [name, f.type, Buffer.from(await f.arrayBuffer())]);
}

/** Nom unique pour un nouveau visuel : « slug-horodatage.ext ». */
export function newVisualName(base: string, f: File) {
  const slug = base.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "visuel";
  return `${slug}-${Date.now().toString(36)}.${VISUAL_TYPES[f.type]}`;
}
