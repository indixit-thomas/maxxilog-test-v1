import { NextResponse, type NextRequest } from "next/server";

// Vérification optimiste : sans cookie de session, on renvoie vers la page de connexion.
// La vérification réelle (signature, expiration, compte actif, rôle) est faite côté serveur dans src/lib/auth.ts.
const PUBLIC = ["/connexion", "/mot-de-passe-oublie"];
const PUBLIC_PREFIX = ["/connexion/lien/", "/reinitialiser/", "/api/relances", "/api/import-visuels"];

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (PUBLIC.some((p) => pathname === p) || PUBLIC_PREFIX.some((p) => pathname.startsWith(p))) return NextResponse.next();
  if (!req.cookies.get("mx_session")) {
    if (pathname.startsWith("/api/")) return new NextResponse("Non authentifié", { status: 401 });
    return NextResponse.redirect(new URL("/connexion", req.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico|img/).*)"] };
