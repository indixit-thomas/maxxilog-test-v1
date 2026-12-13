import { Suspense } from "react";
import { Card, PageTitle } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { activePacks, getSettings, plannedReminders } from "@/lib/campaign-messages";
import { STEP_TYPE, frDate } from "@/lib/mail-templates";
import { CommTabs, ModeBanner } from "../parts";
import { RunNow, SettingForm } from "./Forms";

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
            </p>
            <SettingForm packId={p.id} enabled={s.enabled} days={s.days.join(", ")} sms={s.sms} />
          </div>
        );
      })}
    </div>
  );
}

async function Planned() {
  await requireAdmin();
  const rows = await plannedReminders(45);
  if (!rows.length) return <p className="p-5 text-gray-600">Aucune relance prévue dans les 45 prochains jours.</p>;
  return (
    <table className="w-full text-[14px]">
      <thead><tr className="bg-[#eef2f9] text-left"><th className="p-3">Date</th><th className="p-3">Campagne</th><th className="p-3">Type</th><th className="p-3 text-right">Adhérents concernés aujourd&apos;hui</th><th className="p-3">État</th></tr></thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i} className="border-t">
            <td className="p-3">{frDate(r.date)}</td><td className="p-3">{r.pack.name}</td>
            <td className="p-3">{STEP_TYPE[r.step]} J-{r.daysLeft}</td><td className="p-3 text-right">{r.count}</td>
            <td className="p-3">{r.enabled ? <span className="text-green-700">Prévue</span> : <span className="text-gray-500">Désactivée</span>}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function Page() {
  return (
    <>
      <PageTitle dot={false}>Communication</PageTitle>
      <CommTabs active="/communication/relances" />
      <Suspense fallback={null}><ModeBanner /></Suspense>
      <div className="space-y-6">
        <Card title="Fonctionnement">
          <div className="space-y-2 p-5 text-[14px] text-gray-700">
            <p>Chaque jour à 10 h (et à 17 h pour ce qui ne serait pas encore parti), la plateforme relance par e-mail (et par SMS pour ceux qui l&apos;acceptent) les adhérents qui n&apos;ont pas terminé une étape, aux jours choisis avant chaque date butoir : commande, livraisons, facturation. Un adhérent qui a refusé de commander n&apos;est plus relancé.</p>
            <p>La veille de chaque relance, les administrateurs reçoivent un avis. Deux jours avant la fin des commandes et des livraisons, ils reçoivent la liste des adhérents en retard. Une même relance n&apos;est jamais envoyée deux fois.</p>
          </div>
          <RunNow />
        </Card>
        <Card title="Réglages par campagne"><Suspense fallback={<p className="p-5">Chargement…</p>}><Settings /></Suspense></Card>
        <Card title="Relances prévues"><Suspense fallback={<p className="p-5">Chargement…</p>}><Planned /></Suspense></Card>
      </div>
    </>
  );
}
