import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PageTitle } from "@/components/ui";
import { getPack } from "@/lib/admin-packs";
import { today } from "@/lib/jc";
import { PackForm } from "../PackForm";

async function Form({ params }: { params: PageProps<"/catalogue/campagnes/[id]">["params"] }) {
  const { id } = await params;
  const pack = await getPack(Number(id));
  if (!pack) notFound();
  return <PackForm pack={pack} today={today()} />;
}

export default function Page({ params }: PageProps<"/catalogue/campagnes/[id]">) {
  return (
    <>
      <PageTitle dot={false}>Modification d&apos;une campagne - Informations campagne</PageTitle>
      <Suspense fallback={<p className="px-5">Chargement…</p>}><Form params={params} /></Suspense>
    </>
  );
}
