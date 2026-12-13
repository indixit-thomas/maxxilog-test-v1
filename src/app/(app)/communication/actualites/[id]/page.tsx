import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Card, PageTitle } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { today } from "@/lib/jc";
import { AUDIENCES, audiences, getNews } from "@/lib/news";
import { NewsForm } from "../NewsForm";

async function Content({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const isNew = id === "nouveau";
  const n = isNew ? null : await getNews(Number(id));
  if (!isNew && !n) notFound();
  const t = today();
  const init = n
    ? { title: n.title, content: n.content, start_at: n.start_at, end_at: n.end_at, roles: audiences(n), is_promoted: n.is_promoted, is_urgent: n.is_urgent }
    : { title: "", content: "", start_at: t, end_at: new Date(Date.parse(t) + 14 * 86400000).toISOString().slice(0, 10), roles: ["ROLE_MEMBER"], is_promoted: false, is_urgent: false };
  return (
    <>
      <PageTitle dot={false}>{n ? "Modifier une actualité" : "Ajouter une actualité"}</PageTitle>
      <Card className="mt-8" title={n ? n.title : "Nouvelle actualité"}><NewsForm id={n?.id ?? null} init={init} audiences={AUDIENCES} /></Card>
    </>
  );
}

export default function Page({ params }: PageProps<"/communication/actualites/[id]">) {
  return <Suspense fallback={<p className="bg-white p-8">Chargement…</p>}><Content params={params} /></Suspense>;
}
