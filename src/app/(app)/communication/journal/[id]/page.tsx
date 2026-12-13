import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageTitle } from "@/components/ui";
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
  const status = !l.ok ? <span className="text-danger">Erreur : {c.erreur}</span> : c.mode === "simulation" ? "Simulé (non envoyé)" : c.mode === "test" ? `Envoyé en test vers ${c.redirige_vers}` : "Envoyé";
  return (
    <>
      <div className="box-body">
        <table className="table"><tbody>
          <tr><th>Date</th><td>{l.at}</td></tr>
          <tr><th>Objet</th><td>{l.subject}</td></tr>
          <tr><th>Destinataire</th><td style={{ wordBreak: "break-all" }}>{l.to}</td></tr>
          <tr><th>Statut</th><td>{status}</td></tr>
          {c.sms && <tr><th>SMS</th><td style={{ whiteSpace: "pre-wrap" }}>{c.sms}</td></tr>}
        </tbody></table>
        {/* contenu affiché dans un cadre isolé, sans script */}
        {c.email && <iframe title="Contenu de l'e-mail" sandbox="" srcDoc={c.email} style={{ width: "100%", height: 700, border: "1px solid #ddd" }} />}
      </div>
      <div className="modal-footer">
        <Link href="/communication/journal"><button className="btn dark-white p-x-md" type="button">Retour</button></Link>
      </div>
    </>
  );
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <>
      <PageTitle>Journal des envois</PageTitle>
      <div className="padding">
        <div className="box">
          <div className="box-header row"><div className="col-md-6"><h2>Détail de l&apos;envoi</h2></div><div className="col-md-6 text-right" /></div>
          <div className="box-divider m-a-0" />
          <Suspense fallback={<p className="p-a">Chargement…</p>}><Detail params={params} /></Suspense>
        </div>
      </div>
    </>
  );
}
