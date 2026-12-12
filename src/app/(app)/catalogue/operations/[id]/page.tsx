import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PageTitle } from "@/components/ui";
import { getOperationForm } from "@/lib/admin-operations";
import { q } from "@/lib/jc";
import { OperationForm } from "../OperationForm";

async function Form({ params }: { params: PageProps<"/catalogue/operations/[id]">["params"] }) {
  const { id } = await params;
  const op = await getOperationForm(Number(id));
  if (!op) notFound();
  const [l] = await q<{ pack_id: number }>(`select pack_id from jc.operation_packs where operation_id = $1 limit 1`, [op.id]);
  return <OperationForm op={op} packId={null} back={l ? `/catalogue/campagnes/${l.pack_id}/operations` : "/catalogue/operations"} />;
}

export default function Page({ params }: PageProps<"/catalogue/operations/[id]">) {
  return (
    <>
      <PageTitle dot={false}>Modification d&apos;une opération</PageTitle>
      <Suspense fallback={<p className="px-5">Chargement…</p>}><Form params={params} /></Suspense>
    </>
  );
}
