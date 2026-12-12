export function GET() {
  return new Response("Vous êtes déconnecté. Fermez l'onglet pour terminer la session.", {
    status: 401, headers: { "WWW-Authenticate": 'Basic realm="Maxxilog test"', "content-type": "text/plain; charset=utf-8" },
  });
}
