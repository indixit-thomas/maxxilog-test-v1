import { NextResponse } from "next/server";
import { findToken, markUsed } from "@/lib/tokens";
import { createSession } from "@/lib/session";
import { q } from "@/lib/jc";

// Lien de connexion directe reçu par e-mail (adhérents uniquement, valable 14 jours).
export async function GET(req: Request, ctx: RouteContext<"/connexion/lien/[token]">) {
  const { token } = await ctx.params;
  const url = new URL(req.url);
  const t = await findToken(token, "login");
  if (!t) return NextResponse.redirect(new URL("/connexion?lien=expire", url));
  const [u] = await q<{ role: string; doit_changer_mdp: boolean }>(`select role, doit_changer_mdp from public.users where id = $1`, [t.user_id]);
  if (u?.role !== "adherent") return NextResponse.redirect(new URL("/connexion?lien=expire", url));
  await markUsed(t.id);
  await q(`update public.users set last_login_at = now(), doit_changer_mdp = false where id = $1`, [t.user_id]);
  await createSession(t.user_id, "adherent");
  const next = url.searchParams.get("suite") ?? "/espace";
  return NextResponse.redirect(new URL(/^\/espace(\/[\w\-/]*)?$/.test(next) ? next : "/espace", url));
}
