import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getOperationForm } from "@/lib/admin-operations";
import { q } from "@/lib/jc";
import { OperationForm } from "../OperationForm";
import { WizardTitle } from "../../campagnes/WizardTitle";

async function Form({ params }: { params: PageProps<"/catalogue/operations/[id]">["params"] }) {
  const { id } = await params;
  const op = await getOperationForm(Number(id));
  if (!op) notFound();
  const [l] = await q<{ pack_id: number }>(`select pack_id from jc.operation_packs where operation_id = $1 limit 1`, [op.id]);
  return (
    <>
      <WizardTitle progress={50}>Modification de l&apos;opération {op.name}</WizardTitle>
      <OperationForm op={op} packId={null} back={l ? `/catalogue/campagnes/${l.pack_id}/operations` : "/catalogue/operations"} />
    </>
  );
}

export default function Page({ params }: PageProps<"/catalogue/operations/[id]">) {
  return (
    <>
      <Suspense fallback={<WizardTitle progress={50}>Modification de l&apos;opération</WizardTitle>}><Form params={params} /></Suspense>
    </>
  );
}
