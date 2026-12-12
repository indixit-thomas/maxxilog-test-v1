import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Card, PageTitle } from "@/components/ui";
import { getAdminMember, listCatalogVersions } from "@/lib/admin-members";
import { startActAs } from "@/app/espace/actions";
import { MemberForm } from "./MemberForm";

async function Content({ params }: { params: PageProps<"/utilisateurs/adherents/[id]">["params"] }) {
  const { id } = await params;
  const [m, zones] = await Promise.all([getAdminMember(Number(id)), listCatalogVersions()]);
  if (!m) notFound();
  return (
    <Card title="Edition d'un adhérent" actions={
      <form action={startActAs}><input type="hidden" name="jc_user_id" value={m.id} /><button className="btn-outline px-3 py-1 text-[13px]">Voir son espace</button></form>
    }>
      <MemberForm m={m} zones={zones} />
    </Card>
  );
}

export default function Page({ params }: PageProps<"/utilisateurs/adherents/[id]">) {
  return (
    <>
      <PageTitle dot={false}>Gestion des adhérents</PageTitle>
      <Suspense fallback={<p className="px-5">Chargement…</p>}><Content params={params} /></Suspense>
    </>
  );
}
