import { q } from "@/lib/jc";

/** Visuel de couverture d'une opération (réservé aux utilisateurs connectés, comme toute l'application). */
export async function GET(_: Request, { params }: RouteContext<"/visuels/[name]">) {
  const { name } = await params;
  const [v] = await q<{ mime: string; data: Buffer }>(`select mime, data from public.visuals where name = $1`, [name]);
  if (!v) return new Response("Visuel introuvable", { status: 404 });
  // Un nom de visuel n'est jamais réutilisé pour un autre contenu… sauf réimport du même fichier : cache d'un jour.
  return new Response(new Uint8Array(v.data), { headers: { "content-type": v.mime, "cache-control": "private, max-age=86400" } });
}
