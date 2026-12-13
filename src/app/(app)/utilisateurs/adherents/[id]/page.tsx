import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Card, PageTitle } from "@/components/ui";
import { getAdminMember, getMemberAccess, listCatalogVersions } from "@/lib/admin-members";
import { AccessPanel } from "./AccessPanel";
import { startActAs } from "@/app/espace/actions";
import { MemberForm } from "./MemberForm";

async function Content({ params }: { params: PageProps<"/utilisateurs/adherents/[id]">["params"] }) {
  const { id } = await params;
  const [m, zones, access] = await Promise.all([getAdminMember(Number(id)), listCatalogVersions(), getMemberAccess(Number(id))]);
  if (!m) notFound();
  return (
    <>
    <Card title="Edition d'un adhérent" actions={
      <form action={startActAs}><input type="hidden" name="jc_user_id" value={m.id} />
        <button type="submit" className="btn btn-link p-a-0" style={{ color: "inherit" }}><i className="fa fa-fw fa-eye text-muted" /> <span>Voir son espace</span></button></form>
    }>
      <div className="box-divider m-a-0" />
      <div className="box-body"><MemberForm m={m} zones={zones} /></div>
    </Card>
    <Card title="Accès à la plateforme">
      <div className="box-divider m-a-0" />
      <div className="box-body"><AccessPanel jcUserId={m.id} access={access} /></div>
    </Card>
    </>
  );
}

export default function Page({ params }: PageProps<"/utilisateurs/adherents/[id]">) {
  return (
    <>
      <PageTitle>Gestion des adhérents</PageTitle>
      <Suspense fallback={<p className="padding">Chargement…</p>}><Content params={params} /></Suspense>
    </>
  );
}
