import "server-only";
import { Pool, types, type PoolClient } from "pg";

// Accès au modèle de données d'origine (schéma « jc »), avec dates en texte et entiers en nombres.
const parsers: Record<number, (v: string) => unknown> = {
  20: (v) => Number(v), // int8
  1700: (v) => Number(v), // numeric
  1082: (v) => v, // date -> "AAAA-MM-JJ"
};
const getTypeParser = ((oid: number, format?: "text" | "binary") =>
  parsers[oid] ?? types.getTypeParser(oid, format)) as typeof types.getTypeParser;

const g = globalThis as unknown as { jcPool?: Pool };
export const jcPool =
  g.jcPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 4,
    ssl: process.env.DATABASE_URL?.includes("neon.tech") ? { rejectUnauthorized: true } : undefined,
    types: { getTypeParser },
  });
if (process.env.NODE_ENV !== "production") g.jcPool = jcPool;

export async function q<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T[]> {
  return (await jcPool.query(text, params)).rows as T[];
}

export async function tx<T>(fn: (c: PoolClient) => Promise<T>): Promise<T> {
  const c = await jcPool.connect();
  try {
    await c.query("BEGIN");
    const r = await fn(c);
    await c.query("COMMIT");
    return r;
  } catch (e) {
    await c.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}

/** Date du jour à Paris, au format AAAA-MM-JJ. */
export function today() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());
}
