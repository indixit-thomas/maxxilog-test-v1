import { timingSafeEqual } from "node:crypto";
import { q } from "@/lib/jc";
import { checkVisual, storeVisual } from "@/lib/visuals";

// Route TEMPORAIRE : import des visuels de l'historique, protégée par IMPORT_TOKEN. À supprimer après usage.
function allowed(req: Request) {
  const token = process.env.IMPORT_TOKEN ?? "";
  const got = req.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  return token.length >= 32 && got.length === token.length && timingSafeEqual(Buffer.from(got), Buffer.from(token));
}

export async function POST(req: Request) {
  if (!allowed(req)) return new Response("Non autorisé", { status: 401 });
  const f = (await req.formData()).get("file");
  if (!(f instanceof File) || !f.size) return Response.json({ ok: false, msg: "fichier vide" });
  const bad = checkVisual(f);
  if (bad) return Response.json({ ok: false, msg: bad });
  const ops = await q<{ n: number }>(`select count(*)::int n from jc.operations where image = $1`, [f.name]);
  if (!ops[0]?.n) return Response.json({ ok: false, msg: "aucune opération" });
  await storeVisual(f.name, f);
  return Response.json({ ok: true, msg: `${ops[0].n} opération(s)` });
}

export async function GET(req: Request) {
  if (!allowed(req)) return new Response("Non autorisé", { status: 401 });
  const r = await q<{ used: number; stored: number }>(`select count(distinct image)::int used,
    count(distinct image) filter (where exists (select 1 from public.visuals v where v.name = o.image))::int stored
    from jc.operations o where image is not null`);
  return Response.json(r[0]);
}
