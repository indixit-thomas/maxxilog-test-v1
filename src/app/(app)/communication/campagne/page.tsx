import { Suspense } from "react";
import Link from "next/link";
import { PageTitle } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/jc";
import { packMembers } from "@/lib/campaign-messages";
import { isLate } from "@/lib/relances";
import { ModeBanner } from "../parts";
import { SendForm, type PackChoice } from "./SendForm";

async function Form() {
  await requireAdmin();
  const packs = await q<{ id: number; name: string; open: boolean }>(
    `select id, name, coalesce(validity_end_date, order_deadline) >= jc.now_paris()::date open from jc.pack where pack_version = 3
      order by validity_start_date desc limit 15`);
  const choices: PackChoice[] = [];
  for (const p of packs) {
    const m = await packMembers(p.id);
    choices.push({ id: p.id, name: p.name, open: p.open, counts: {
      tous: m.length, "17": m.filter((x) => isLate(x, 17)).length, "18": m.filter((x) => isLate(x, 18)).length,
      "19": m.filter((x) => isLate(x, 19)).length, "20": m.filter((x) => isLate(x, 20)).length,
    } });
  }
  return <SendForm packs={choices} />;
}

export default function Page() {
  return (
    <>
      <PageTitle>Mails groupés</PageTitle>
      <div className="padding">
        <div className="box">
          <div className="box-header row">
            <div className="col-md-6"><h2>Message aux adhérents d&apos;une campagne</h2></div>
            <div className="col-md-6 text-right">
              <Link href="/communication"><i className="fa fa-fw fa-arrow-left text-muted text-md m-l" /> <span>Retour aux mails groupés</span></Link>
            </div>
          </div>
          <div className="box-divider m-a-0" />
          <div className="box-body">
            <Suspense fallback={null}><ModeBanner /></Suspense>
            <div className="p-a-lg"><Suspense fallback={<p>Chargement…</p>}><Form /></Suspense></div>
          </div>
        </div>
      </div>
    </>
  );
}
