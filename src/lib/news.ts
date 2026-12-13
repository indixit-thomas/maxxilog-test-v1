import "server-only";
import { q } from "./jc";

// Actualités (table jc.news d'origine) : affichées en haut de l'accueil du public visé, entre deux dates.
// Une actualité « à la une » s'ouvre en fenêtre ; « urgente », elle est en rouge.
export const AUDIENCES = [
  { id: "ROLE_MEMBER", label: "Adhérent" }, { id: "ROLE_ADMIN", label: "Admin" },
  { id: "ROLE_GENERALSERVICE", label: "Services généraux" }, { id: "ROLE_PRINTER", label: "Imprimeur" },
] as const;

export type News = { id: number; title: string; content: string; start_at: string; end_at: string; target_audience: string;
  is_promoted: boolean; is_urgent: boolean; created_at: string; start_dt: string; end_dt: string };
const COLS = `id, title, content, to_char(start_at, 'YYYY-MM-DD') start_at, to_char(end_at, 'YYYY-MM-DD') end_at, target_audience,
  is_promoted, is_urgent, to_char(created_at, 'DD/MM/YYYY HH24:MI') created_at,
  to_char(start_at, 'DD/MM/YYYY HH24:MI:SS') start_dt, to_char(end_at, 'DD/MM/YYYY HH24:MI:SS') end_dt`;

export const audiences = (n: Pick<News, "target_audience">) => {
  try { return (JSON.parse(n.target_audience) as string[]).filter(Boolean); } catch { return []; }
};

export const listNews = () => q<News>(`select ${COLS} from jc.news order by id desc`);
export async function getNews(id: number) {
  const [n] = await q<News>(`select ${COLS} from jc.news where id = $1`, [id]);
  return n ?? null;
}

/** Actualités en cours pour un public : la plus récente « à la une » à part, les autres en liste. */
export async function currentNews(role: (typeof AUDIENCES)[number]["id"]) {
  const rows = await q<News>(`select ${COLS} from jc.news where start_at <= jc.now_paris() and end_at >= jc.now_paris() and target_audience like $1 order by id desc`,
    [`%"${role}"%`]);
  return { promoted: rows.find((r) => r.is_promoted) ?? null, others: rows.filter((r) => !r.is_promoted) };
}
