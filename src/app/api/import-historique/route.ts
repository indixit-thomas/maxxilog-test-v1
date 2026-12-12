// Point d'import TEMPORAIRE de l'historique anonymisé. À supprimer après l'import.
// Inactif (404) tant que la variable IMPORT_TOKEN (≥ 32 caractères) n'est pas définie.
import { timingSafeEqual } from "node:crypto";
import { gunzipSync } from "node:zlib";
import { Client } from "pg";

export const maxDuration = 300;

function authorized(req: Request) {
  const expected = process.env.IMPORT_TOKEN ?? "";
  const given = req.headers.get("x-import-token") ?? "";
  if (expected.length < 32 || given.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(given), Buffer.from(expected));
}

export async function POST(req: Request) {
  if (!authorized(req)) return new Response("Not found", { status: 404 });
  const sql = gunzipSync(Buffer.from(await req.arrayBuffer())).toString("utf8");
  const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  const client = new Client({ connectionString: url, ssl: url?.includes("neon.tech") ? { rejectUnauthorized: true } : undefined });
  await client.connect();
  try {
    await client.query("BEGIN");
    await client.query(sql);
    await client.query("COMMIT");
    return Response.json({ ok: true, bytes: sql.length });
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    return Response.json({ ok: false, error: (e as Error).message }, { status: 500 });
  } finally {
    await client.end();
  }
}
