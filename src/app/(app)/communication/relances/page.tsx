import { Suspense } from "react";
import Link from "next/link";
import { Card, PageTitle } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { ALERT_LABEL, frDate } from "@/lib/mail-templates";
import { activePacks, calendar, getSettings, queueGroups, queueRows } from "@/lib/relances";
import { CommTabs, ModeBanner } from "../parts";
import { QueueTable, RunNow, SettingForm } from "./Forms";

type Search = Promise<{ campagne?: string; type?: string; j?: string; date?: string }>;
const groupHref = (g: { pack_id: number; type_alert: number; nb_days: number; date: string }) =>
  `/communication/relances?campagne=${g.pack_id}&type=${g.type_alert}&j=${g.nb_days}&date=${g.date}#detail`;

async function Groups({ searchParams }: { searchParams: Search }) {
  await requireAdmin();
  const sp = await searchParams;
  const groups = await queueGroups();
  const current = groups.find((g) => String(g.pack_id) === sp.campagne && String(g.type_alert) === sp.type && String(g.nb_days) === sp.j && g.date === sp.date);
  return (
    <>
      <Card title="Filtrage des Relances">
        {!groups.length ? <p className="p-5 text-gray-600">Aucune relance en file d&apos;attente. Les relances automatiques sont préparées deux jours avant leur date d&apos;envoi.</p> : (
          <table className="w-full text-[14px]">
            <thead><tr className="bg-[#eef2f9] text-left"><th className="p-3">Date d&apos;envoi</th><th className="p-3">Campagne</th><th className="p-3">Type d&apos;alerte</th>
              <th className="p-3 text-right">À autoriser</th><th className="p-3 text-right">Autorisées</th><th className="p-3"></th></tr></thead>
            <tbody>
              {groups.map((g, i) => (
                <tr key={i} className={`border-t ${g === current ? "bg-[#fff7e0]" : ""}`}>
                  <td className="p-3">{frDate(g.date)}</td><td className="p-3">{g.pack}</td>
                  <td className="p-3">{ALERT_LABEL[g.type_alert]}{g.type_alert !== 16 && !g.manual ? ` J-${g.nb_days}` : ""}{g.manual ? " (manuelle)" : ""}</td>
                  <td className="p-3 text-right">{g.pending}</td>
                  <td className="p-3 text-right">{g.allowed}{g.forced ? <span className="text-red"> · {g.forced} en échec</span> : null}</td>
                  <td className="p-3"><Link href={groupHref(g)} className="text-brand underline">Valider</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
      {current && <Detail g={current} />}
    </>
  );
}

async function Detail({ g }: { g: Awaited<ReturnType<typeof queueGroups>>[number] }) {
  const rows = await queueRows({ packId: g.pack_id, type: g.type_alert, nbDays: g.nb_days, date: g.date });
  const title = `${g.pack} | ${ALERT_LABEL[g.type_alert]}${g.type_alert !== 16 && !g.manual ? ` J-${g.nb_days}` : ""} | envoi le ${frDate(g.date)}`;
  return (
    <div id="detail"><Card title={title}><QueueTable rows={rows} /></Card></div>
  );
}

async function Settings() {
  await requireAdmin();
  const packs = await activePacks();
  if (!packs.length) return <p className="p-5 text-gray-600">Aucune campagne en cours ou à venir.</p>;
  const settings = await getSettings(packs.map((p) => p.id));
  return (
    <div className="divide-y">
      {packs.map((p) => {
        const s = settings.find((x) => x.pack_id === p.id)!;
        return (
          <div key={p.id} className="p-5">
            <p className="font-semibold">{p.name}</p>
            <p className="mb-3 text-[13px] text-gray-600">
              Fin des commandes : {frDate(p.order_deadline) || "—"} · Fin des livraisons : {frDate(p.delivery_deadline) || "—"} · Fin de la facturation : {frDate(p.billing_deadline) || "—"}
              {p.cadenced_deliveries_deadline ? ` · Fin du devis transport : ${frDate(p.cadenced_deliveries_deadline)}` : ""}
            </p>
            <SettingForm packId={p.id} enabled={s.enabled} days={s.days.join(", ")} />
          </div>
        );
      })}
    </div>
  );
}

async function Calendar() {
  await requireAdmin();
  const rows = await calendar(45);
  if (!rows.length) return <p className="p-5 text-gray-600">Aucune relance automatique dans les 45 prochains jours.</p>;
  return (
    <table className="w-full text-[14px]">
      <thead><tr className="bg-[#eef2f9] text-left"><th className="p-3">Date d&apos;envoi</th><th className="p-3">Campagne</th><th className="p-3">Type</th><th className="p-3 text-right">Adhérents en retard aujourd&apos;hui</th><th className="p-3">État</th></tr></thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i} className="border-t">
            <td className="p-3">{frDate(r.date)}</td><td className="p-3">{r.pack.name}</td>
            <td className="p-3">{ALERT_LABEL[r.type]} J-{r.daysLeft}</td><td className="p-3 text-right">{r.count}</td>
            <td className="p-3">{r.enabled ? <span className="text-green-700">Prévue (préparée le {frDate(new Date(Date.parse(r.date) - 2 * 86400000).toISOString())})</span> : <span className="text-gray-500">Désactivée</span>}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function Page({ searchParams }: { searchParams: Search }) {
  return (
    <>
      <PageTitle dot={false}>Gestion des relances</PageTitle>
      <CommTabs active="/communication/relances" />
      <Suspense fallback={null}><ModeBanner /></Suspense>
      <div className="space-y-6">
        <Card title="Fonctionnement">
          <div className="space-y-2 p-5 text-[14px] text-gray-700">
            <p>Comme dans l&apos;outil d&apos;origine, les relances automatiques (J-15, J-10 et J-5 avant chaque date butoir : commande, livraisons, facturation, devis transport) sont <strong>préparées deux jours à l&apos;avance</strong> pour les adhérents qui n&apos;ont pas terminé l&apos;étape. Les administrateurs en sont avertis par e-mail. <strong>Elles ne partent que si vous les autorisez</strong> ci-dessous.</p>
            <p>Les relances autorisées partent le jour prévu, à 10 h et 17 h. Une relance devenue inutile (étape terminée entre-temps) n&apos;est pas envoyée. L&apos;annonce d&apos;une nouvelle campagne part automatiquement le jour de son ouverture. Les relances manuelles, ajoutées depuis le suivi d&apos;une opération, attendent aussi votre autorisation.</p>
            <p>Canal : l&apos;e-mail pour les adhérents qui l&apos;acceptent (avec leurs suppléants en copie), sinon le SMS. Deux jours avant la fin des commandes et des livraisons, les administrateurs reçoivent la liste des adhérents à relancer par téléphone.</p>
          </div>
          <RunNow />
        </Card>
        <Suspense fallback={<p className="p-5">Chargement…</p>}><Groups searchParams={searchParams} /></Suspense>
        <Card title="Réglages par campagne"><Suspense fallback={<p className="p-5">Chargement…</p>}><Settings /></Suspense></Card>
        <Card title="Calendrier des relances automatiques"><Suspense fallback={<p className="p-5">Chargement…</p>}><Calendar /></Suspense></Card>
      </div>
    </>
  );
}
