import { Suspense } from "react";
import { Card, PageTitle } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { IMPORT_TYPES, importHistory, importableOperations } from "@/lib/imports";
import { ImportForm } from "./ImportForm";

async function Form() {
  await requireAdmin();
  const ops = await importableOperations();
  const types = Object.entries(IMPORT_TYPES).map(([id, t]) => ({ id, label: t.label, cols: t.cols }));
  return <ImportForm types={types} ops={ops} />;
}

async function History() {
  await requireAdmin();
  const rows = await importHistory();
  if (!rows.length) return <p className="p-6 text-gray-600">Aucun import.</p>;
  return (
    <table className="w-full text-[14px]">
      <thead><tr className="bg-[#eef2f9] text-left"><th className="p-3">Date</th><th className="p-3">Opération</th><th className="p-3">Type</th>
        <th className="p-3 text-right">Lignes</th><th className="p-3 text-right">Importées</th><th className="p-3 text-right">Erreurs</th></tr></thead>
      <tbody>{rows.map((r) => (
        <tr key={r.id} className="border-t"><td className="p-3">{r.date ?? ""}</td><td className="p-3">{r.op}{r.pack ? <span className="block text-[12px] text-gray-500">{r.pack}</span> : null}</td>
          <td className="p-3">{r.type}</td><td className="p-3 text-right">{r.nb_line}</td><td className="p-3 text-right">{r.nb_success}</td>
          <td className={`p-3 text-right ${Number(r.nb_error) ? "text-red" : ""}`}>{r.nb_error}</td></tr>))}</tbody>
    </table>
  );
}

export default function Page() {
  return (
    <>
      <PageTitle dot={false}>Importation des données campagne</PageTitle>
      <div className="mt-8 space-y-6">
        <Card title="Nouvel import">
          <p className="px-8 pt-5 text-[13px] text-gray-600">Comme dans l&apos;outil d&apos;origine : une ligne par magasin (code magasin), mise à jour si le magasin a déjà une valeur pour l&apos;opération. Les engagements servent aux campagnes de type C, les affectations aux campagnes de type D, les zones primaires aux opérations avec zone primaire.</p>
          <Suspense fallback={<p className="p-6">Chargement…</p>}><Form /></Suspense>
        </Card>
        <Card title="Historique des imports"><Suspense fallback={<p className="p-6">Chargement…</p>}><History /></Suspense></Card>
      </div>
    </>
  );
}
