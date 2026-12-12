import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PageTitle } from "@/components/ui";
import { getPack } from "@/lib/admin-packs";
import { defaultsForType } from "@/lib/admin-operations";
import { OperationForm } from "../OperationForm";

async function Form({ searchParams }: { searchParams: PageProps<"/catalogue/operations/nouvelle">["searchParams"] }) {
  const { campagne } = await searchParams;
  const pack = await getPack(Number(campagne));
  if (!pack) notFound();
  return (
    <>
      <p className="mx-5 mb-3 text-[15px]">Campagne <span className="badge-red">{pack.slug}</span> {pack.name}</p>
      <OperationForm packId={pack.id} back={`/catalogue/campagnes/${pack.id}/operations`}
        op={{ ...defaultsForType(pack.operation_category), nb_by_package: 100, min_by_order: 0, min_by_repiquage: 0, nb_pages: 0, format_width: 0, format_length: 0,
          format_thickness: 0, weight: 0, nb_by_pallet: 0, price_store: 0, price_primary: 0, price_complementary: 0,
          operation_validity_start_date: pack.validity_start_date, operation_validity_end_date: pack.validity_end_date }} />
    </>
  );
}

export default function Page({ searchParams }: PageProps<"/catalogue/operations/nouvelle">) {
  return (
    <>
      <PageTitle dot={false}>Ajout d&apos;une opération</PageTitle>
      <Suspense fallback={<p className="px-5">Chargement…</p>}><Form searchParams={searchParams} /></Suspense>
    </>
  );
}
