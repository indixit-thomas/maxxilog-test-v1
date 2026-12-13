import { Suspense } from "react";
import { notFound } from "next/navigation";
import { WizardTitle } from "../WizardTitle";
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
      <WizardTitle progress={10}>Modification d&apos;une campagne - Informations campagne</WizardTitle>
      <Suspense fallback={<p className="p-a">Chargement…</p>}><Form params={params} /></Suspense>
    </>
  );
}
