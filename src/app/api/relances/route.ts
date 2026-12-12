import { timingSafeEqual } from "node:crypto";
import { runDailyReminders } from "@/lib/campaign-messages";
import { summarize } from "@/lib/messaging";

// Relances automatiques quotidiennes, déclenchées par Vercel Schedules (voir vercel.json).
// La route est publique : seul l'appel portant le secret CRON_SECRET est accepté.
export const maxDuration = 300;

function authorized(req: Request) {
  const secret = process.env.CRON_SECRET;
  const got = req.headers.get("authorization") ?? "";
  if (!secret || secret.length < 16) return false;
  const a = Buffer.from(got), b = Buffer.from(`Bearer ${secret}`);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function GET(req: Request) {
  if (!authorized(req)) return new Response("Non autorisé", { status: 401 });
  const r = await runDailyReminders();
  console.log(`[relances ${r.day}]`, r.log.join(" | ") || "aucune", "—", summarize(r.results));
  return Response.json({ day: r.day, log: r.log, summary: summarize(r.results) });
}
