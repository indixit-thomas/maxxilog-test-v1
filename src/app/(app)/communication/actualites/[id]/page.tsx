import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PageTitle } from "@/components/ui";
import { Flash } from "@/components/orig/Flash";
import { requireAdmin } from "@/lib/auth";
import { AUDIENCES, audiences, getNews } from "@/lib/news";
import { DeleteForm } from "../../ClientParts";
import { FormBox, Show } from "../../Show";
import { NewsForm } from "../NewsForm";
import { deleteNews } from "../actions";

async function Content({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (id === "nouveau") return (
    <FormBox title="Ajout d'un message d'accueil">
      <NewsForm id={null} audiences={AUDIENCES} init={{ title: "", content: "", start_at: "", end_at: "", roles: [], is_promoted: false, is_urgent: false }} />
    </FormBox>
  );
  const n = /^\d+$/.test(id) ? await getNews(Number(id)) : null;
  if (!n) notFound();
  return (
    <>
      <Flash />
      <Show title="Visualisation d'un message d'accueil" back="/communication/actualites" edit={`/communication/actualites/${n.id}/modifier`}
        del={<DeleteForm action={deleteNews.bind(null, Number(n.id))} confirmText="Voulez vous supprimer le message d'accueil?" />}
        rows={[["#", n.id], ["Titre", n.title], ["Contenu", <div key="c" dangerouslySetInnerHTML={{ __html: n.content }} />], ["Début", n.start_dt], ["Fin", n.end_dt],
          ["Cible", audiences(n).join(", ")], ["Mise en avant", n.is_promoted ? "Oui" : "Non"], ["Urgent", n.is_urgent ? "Oui" : "Non"]]} />
    </>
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
