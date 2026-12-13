import "server-only";
import { q } from "./jc";

// Stratégies de communication (table jc.communication_strategy d'origine) : un visuel affiché sur l'accueil
// du public visé entre deux dates. Le fichier est stocké dans public.visuals sous le nom gardé dans « document ».
export type Strategy = { id: number; title: string; document: string | null; document_name: string | null; image: string | null;
  start_at: string; end_at: string; start_dt: string; end_dt: string; target_audience: string };

const COLS = `s.id, s.title, s.document, s.document_name, (select v.name from public.visuals v where v.name = s.document) image,
  to_char(s.start_at, 'YYYY-MM-DD') start_at, to_char(s.end_at, 'YYYY-MM-DD') end_at,
  to_char(s.start_at, 'DD/MM/YYYY HH24:MI:SS') start_dt, to_char(s.end_at, 'DD/MM/YYYY HH24:MI:SS') end_dt, s.target_audience`;

export const listStrategies = () => q<Strategy>(`select ${COLS} from jc.communication_strategy s order by s.id`);
export async function getStrategy(id: number) {
  const [s] = await q<Strategy>(`select ${COLS} from jc.communication_strategy s where s.id = $1`, [id]);
  return s ?? null;
}

/** Stratégie en cours pour un public (la plus récente), comme sur les accueils d'origine. */
export async function currentStrategy(role: string) {
  const [s] = await q<Strategy>(`select ${COLS} from jc.communication_strategy s
    where s.start_at <= jc.now_paris() and s.end_at >= jc.now_paris() and s.target_audience like $1 order by s.id desc limit 1`, [`%"${role}"%`]);
  return s ?? null;
}
