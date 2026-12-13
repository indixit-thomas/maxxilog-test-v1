import { q } from "@/lib/jc";
import { GUIDE } from "@/lib/guide";

/** Guide utilisateur PDF (téléchargement, comme /download/guide de l'outil d'origine). Envoyé morceau par morceau. */
export async function GET() {
  const parts = await q<{ idx: number; size: number }>(
    `select idx, length(data) size from public.document_chunks where name = $1 order by idx`, [GUIDE]);
  if (!parts.length) return new Response("Le guide utilisateur n'est pas encore disponible.", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
  let i = 0;
  const body = new ReadableStream<Uint8Array>({
    async pull(ctrl) {
      if (i >= parts.length) return ctrl.close();
      const [c] = await q<{ data: Buffer }>(`select data from public.document_chunks where name = $1 and idx = $2`, [GUIDE, parts[i++].idx]);
      ctrl.enqueue(new Uint8Array(c.data));
    },
  });
  return new Response(body, {
    headers: {
      "content-type": "application/pdf",
      "content-length": String(parts.reduce((s, p) => s + Number(p.size), 0)),
      "content-disposition": `attachment; filename="Guide utilisateur application Catalogues.pdf"`,
      "cache-control": "private, max-age=3600",
    },
  });
}
