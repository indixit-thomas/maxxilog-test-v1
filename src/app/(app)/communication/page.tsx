import { Suspense } from "react";
import Link from "next/link";
import { PageTitle } from "@/components/ui";
import { Flash } from "@/components/orig/Flash";
import { requireAdmin } from "@/lib/auth";
import { groupMembers } from "@/lib/group-mail";
import { ModeBanner } from "./parts";
import { GroupMailForm } from "./GroupMailForm";

async function Form() {
  await requireAdmin();
  const members = await groupMembers();
  return <GroupMailForm members={members.map((m) => ({
    id: Number(m.id), label: [m.civility, m.name, m.surnames].filter(Boolean).join(" "), sort: `${m.name} ${m.surnames ?? ""}`, stores: m.stores,
  }))} />;
}

export default function Page() {
  return (
    <>
      <PageTitle>Mails groupés</PageTitle>
      <div className="padding">
        <div className="box">
          <div className="box-header row">
            <div className="col-md-6"><h2>Création mails groupés</h2></div>
            <div className="col-md-6 text-right">
              <Link href="/communication/campagne"><i className="fa fa-fw fa-envelope text-muted text-md m-l" /> <span>Message aux adhérents d&apos;une campagne</span></Link>
            </div>
          </div>
          <div className="flash"><Flash /></div>
          <div className="padding">
            <div className="box-body">
              <div className="col-12">
                <Suspense fallback={null}><ModeBanner /></Suspense>
                <div className="p-a-lg">
                  <Suspense fallback={<p>Chargement…</p>}><Form /></Suspense>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
