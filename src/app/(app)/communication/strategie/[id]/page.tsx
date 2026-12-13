import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PageTitle } from "@/components/ui";
import { Flash } from "@/components/orig/Flash";
import { requireAdmin } from "@/lib/auth";
import { AUDIENCES, audiences } from "@/lib/news";
import { getStrategy } from "@/lib/strategy";
import { DeleteForm } from "../../ClientParts";
import { FormBox, Show } from "../../Show";
import { StrategyForm } from "../StrategyForm";
import { deleteStrategy } from "../actions";

async function Content({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (id === "nouveau") return (
    <FormBox title="Ajout d'une stratégie de communication">
      <StrategyForm id={null} audiences={AUDIENCES} init={{ title: "", start_at: "", end_at: "", roles: [], image: null }} />
    </FormBox>
  );
  const s = /^\d+$/.test(id) ? await getStrategy(Number(id)) : null;
  if (!s) notFound();
  return (
    <>
      <Flash />
      <Show title="Visualisation d'une stratégie de communication" back="/communication/strategie" edit={`/communication/strategie/${s.id}/modifier`}
        del={<DeleteForm action={deleteStrategy.bind(null, Number(s.id))} confirmText="Voulez vous supprimer la stratégie de communication?" />}
        rows={[["#", s.id], ["Titre", s.title], ["Début", s.start_dt], ["Fin", s.end_dt], ["Cible", audiences(s).join(", ")],
          ["Image", s.image
            // eslint-disable-next-line @next/next/no-img-element
            ? <img key="i" src={`/visuels/${encodeURIComponent(s.image)}`} alt={s.document_name ?? s.title} className="img-responsive com-strat-width" style={{ maxWidth: 400 }} />
            : s.document_name ?? ""]]} />
    </>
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
