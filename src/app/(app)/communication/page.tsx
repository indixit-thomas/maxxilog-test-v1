import { Suspense } from "react";
import { Card, PageTitle } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/jc";
import { packMembers } from "@/lib/campaign-messages";
import { isLate } from "@/lib/relances";
import { CommTabs, ModeBanner } from "./parts";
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
      <PageTitle dot={false}>Communication</PageTitle>
      <CommTabs active="/communication" />
      <Suspense fallback={null}><ModeBanner /></Suspense>
      <Card title="Envoyer un message aux adhérents">
        <Suspense fallback={<p className="p-5">Chargement…</p>}><Form /></Suspense>
      </Card>
    </>
  );
}
