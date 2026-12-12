import { NextResponse, type NextRequest } from "next/server";

// Protection simple de la version de test : authentification HTTP Basic (utilisateur libre, mot de passe APP_PASSWORD).
export function proxy(req: NextRequest) {
  const pwd = process.env.APP_PASSWORD;
  if (!pwd) return NextResponse.next();
  const auth = req.headers.get("authorization");
  if (auth?.startsWith("Basic ")) {
    const [, pass] = atob(auth.slice(6)).split(":");
    if (pass === pwd) return NextResponse.next();
  }
  return new NextResponse("Authentification requise", { status: 401, headers: { "WWW-Authenticate": 'Basic realm="Maxxilog test"' } });
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
