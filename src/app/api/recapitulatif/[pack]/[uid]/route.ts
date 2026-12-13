import { getCurrentUser } from "@/lib/auth";
import { getMember } from "@/lib/member";
import { buildRecapPdf } from "@/lib/recap-pdf";

/** Récapitulatif de commande en PDF : l'administrateur pour tout adhérent, l'adhérent pour lui seul. */
export async function GET(_: Request, { params }: RouteContext<"/api/recapitulatif/[pack]/[uid]">) {
  const { pack, uid: raw } = await params;
  const uid = Number(raw);
  const notFound = new Response("Récapitulatif introuvable", { status: 404 });
  if (!Number.isInteger(uid)) return notFound;
  const me = await getCurrentUser();
  if (me.role !== "admin" && (await getMember()).jcUserId !== uid) return notFound;
  const pdf = await buildRecapPdf(uid, pack);
  if (!pdf) return notFound;
  return new Response(new Uint8Array(pdf.buffer), {
    headers: { "content-type": "application/pdf", "content-disposition": `inline; filename="${pdf.filename}"`, "cache-control": "private, no-store" },
  });
}
