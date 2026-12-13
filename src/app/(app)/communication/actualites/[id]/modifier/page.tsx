import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PageTitle } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { AUDIENCES, audiences, getNews } from "@/lib/news";
import { FormBox } from "../../../Show";
import { NewsForm } from "../../NewsForm";

async function Content({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const n = /^\d+$/.test(id) ? await getNews(Number(id)) : null;
  if (!n) notFound();
  return (
    <FormBox title="Edition d'un message d'accueil">
      <NewsForm id={Number(n.id)} audiences={AUDIENCES}
        init={{ title: n.title, content: n.content, start_at: n.start_at, end_at: n.end_at, roles: audiences(n), is_promoted: n.is_promoted, is_urgent: n.is_urgent }} />
    </FormBox>
  );
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <>
      <PageTitle>Gestion des messages d&apos;accueil</PageTitle>
      <Suspense fallback={<p className="p-a">Chargement…</p>}><Content params={params} /></Suspense>
    </>
  );
}
