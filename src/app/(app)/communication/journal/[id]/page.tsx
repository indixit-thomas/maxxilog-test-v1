import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, PageTitle } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/jc";

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const [l] = await q<{ subject: string | null; to: string | null; at: string | null; ok: boolean; content: string | null }>(
    `select subject, sended_to "to", to_char(date_send, 'DD/MM/YYYY HH24:MI') at, succes ok, content from jc.sender_log where id = $1`, [id]);
  if (!l) notFound();
  let c: { email?: string; sms?: string; mode?: string; erreur?: string; redirige_vers?: string } = {};
  try { c = JSON.parse(l.content ?? "{}"); } catch { c = { email: l.content ?? "" }; }
  return (
    <div className="space-y-4 p-5 text-[14px]">
      <dl className="grid grid-cols-[160px_1fr] gap-y-1">
        <dt className="text-gray-500">Date</dt><dd>{l.at}</dd>
        <dt className="text-gray-500">Objet</dt><dd>{l.subject}</dd>
        <dt className="text-gray-500">Destinataire</dt><dd>{l.to}</dd>
        <dt className="text-gray-500">Statut</dt><dd>{!l.ok ? <span className="text-red">Erreur : {c.erreur}</span> : c.mode === "simulation" ? "Simulé (non envoyé)" : c.mode === "test" ? `Envoyé en test vers ${c.redirige_vers}` : "Envoyé"}</dd>
      </dl>
      {c.sms && <div><p className="mb-1 font-semibold">SMS</p><p className="whitespace-pre-wrap rounded bg-gray-100 p-3">{c.sms}</p></div>}
      {c.email && <div><p className="mb-1 font-semibold">E-mail</p>
        {/* contenu affiché dans un cadre isolé, sans script */}
        <iframe title="Contenu de l'e-mail" sandbox="" srcDoc={c.email} className="h-[700px] w-full border" /></div>}
    </div>
  );
}

export default function Page({ params }: PageProps<"/communication/journal/[id]">) {
  return (
    <>
      <PageTitle dot={false}>Communication</PageTitle>
      <p className="mb-4"><Link href="/communication/journal" className="text-brand underline">← Retour au journal</Link></p>
      <Card title="Détail de l'envoi"><Suspense fallback={<p className="p-5">Chargement…</p>}><Detail params={params} /></Suspense></Card>
    </>
  );
}
