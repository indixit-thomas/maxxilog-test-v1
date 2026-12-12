import { Suspense } from "react";
import { PageTitle } from "@/components/ui";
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
      <PageTitle dot={false}>Ajout d&apos;une nouvelle campagne - Informations campagne</PageTitle>
      <Suspense fallback={<p className="px-5">Chargement…</p>}><Form /></Suspense>
    </>
  );
}
