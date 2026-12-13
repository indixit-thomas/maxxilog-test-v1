import { destroySession } from "@/lib/session";

/** Déconnexion par lien, comme le « Déconnexion » d'origine. */
export async function GET(req: Request) {
  await destroySession();
  return Response.redirect(new URL("/connexion", req.url), 303);
}
