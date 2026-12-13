import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PageTitle } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { AUDIENCES, audiences } from "@/lib/news";
import { getStrategy } from "@/lib/strategy";
import { FormBox } from "../../../Show";
import { StrategyForm } from "../../StrategyForm";

async function Content({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const s = /^\d+$/.test(id) ? await getStrategy(Number(id)) : null;
  if (!s) notFound();
  return (
    <FormBox title="Edition d'une stratégie de communication">
      <StrategyForm id={Number(s.id)} audiences={AUDIENCES} init={{ title: s.title, start_at: s.start_at, end_at: s.end_at, roles: audiences(s), image: s.image }} />
    </FormBox>
  );
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <>
      <PageTitle>Gestion des stratégies de communication</PageTitle>
      <Suspense fallback={<p className="p-a">Chargement…</p>}><Content params={params} /></Suspense>
    </>
  );
}
