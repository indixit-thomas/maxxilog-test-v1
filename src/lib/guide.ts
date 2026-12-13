import "server-only";
import { q } from "./jc";

export const GUIDE = "guide";
export const CHUNK = 3 * 1024 * 1024;

export async function guideInfo() {
  const [r] = await q<{ parts: number; size: number; at: string | null }>(
    `select count(*)::int parts, coalesce(sum(length(data)), 0)::int size, to_char((max(created_at) at time zone current_setting('TimeZone')) at time zone 'Europe/Paris', 'DD/MM/YYYY HH24:MI') at
       from public.document_chunks where name = $1`, [GUIDE]);
  return r;
}
