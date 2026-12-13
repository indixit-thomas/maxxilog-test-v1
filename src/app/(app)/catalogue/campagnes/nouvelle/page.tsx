import { Suspense } from "react";
import { WizardTitle } from "../WizardTitle";
import { requireAdmin } from "@/lib/auth";
import { today } from "@/lib/jc";
import { PackForm } from "../PackForm";

async function Form() {
  await requireAdmin();
  return <PackForm pack={null} today={today()} />;
}

export default function Page() {
  return (
    <>
      <WizardTitle progress={10}>Ajout d&apos;une nouvelle campagne - Informations campagne</WizardTitle>
      <Suspense fallback={<p className="p-a">Chargement…</p>}><Form /></Suspense>
    </>
  );
}
