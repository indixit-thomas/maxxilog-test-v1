import { Suspense } from "react";
import { Card, PageTitle } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/jc";
import { CommTabs } from "../parts";
import { LogTable, type LogRow } from "./LogTable";

async function List() {
  await requireAdmin();
  const rows = await q<LogRow>(
    `select l.id, to_char(l.date_send, 'YYYY-MM-DD HH24:MI') at, l.subject, l.sended_to "to", l.succes ok,
            coalesce(nullif(trim(concat_ws(' ', u.name, u.surnames)), ''), '') member,
            (l.content like '{%' and l.content::jsonb ? 'email') has_email, (l.content like '{%' and l.content::jsonb ? 'sms') has_sms,
            case when l.content like '{%' then l.content::jsonb ->> 'mode' end mode
       from jc.sender_log l left join jc."user" u on u.id = l.user_id
      order by l.date_send desc nulls last, l.id desc limit 2000`);
  return <LogTable rows={rows} />;
}

export default function Page() {
  return (
    <>
      <PageTitle dot={false}>Communication</PageTitle>
      <CommTabs active="/communication/journal" />
      <Card title="Journal des envois (2 000 derniers, historique compris)">
        <Suspense fallback={<p className="p-5">Chargement…</p>}><List /></Suspense>
      </Card>
    </>
  );
}
