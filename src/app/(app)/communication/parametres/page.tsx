import { Suspense } from "react";
import { connection } from "next/server";
import { Card, PageTitle } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { appUrl, messagingConfig } from "@/lib/messaging";
import { CommTabs, ModeBanner } from "../parts";
import { TestForm } from "./TestForm";

async function Config() {
  await connection();
  await requireAdmin();
  const c = messagingConfig();
  const yes = (v: unknown, txt?: string) => (v ? <span className="text-green-700">{txt ?? "Oui"}</span> : <span className="text-red">Non configuré</span>);
  return (
    <dl className="grid grid-cols-[260px_1fr] gap-y-2 p-5 text-[14px]">
      <dt className="text-gray-500">Mode (MESSAGES_MODE)</dt><dd><strong>{c.mode}</strong></dd>
      <dt className="text-gray-500">Fournisseur e-mail</dt><dd>{yes(c.emailProvider, c.emailProvider ?? "")}</dd>
      <dt className="text-gray-500">Fournisseur SMS</dt><dd>{yes(c.smsProvider, c.smsProvider ?? "")}</dd>
      <dt className="text-gray-500">Expéditeur e-mail (MAIL_FROM)</dt><dd>{c.from}</dd>
      <dt className="text-gray-500">Expéditeur SMS (SMS_SENDER)</dt><dd>{c.smsSender}</dd>
      <dt className="text-gray-500">Adresse de test (MESSAGES_TEST_EMAIL)</dt><dd>{c.testEmail ?? "—"}</dd>
      <dt className="text-gray-500">Portable de test (MESSAGES_TEST_PHONE)</dt><dd>{c.testPhone ?? "—"}</dd>
      <dt className="text-gray-500">Adresse du site dans les liens</dt><dd>{appUrl()}</dd>
    </dl>
  );
}

export default function Page() {
  return (
    <>
      <PageTitle dot={false}>Communication</PageTitle>
      <CommTabs active="/communication/parametres" />
      <Suspense fallback={null}><ModeBanner /></Suspense>
      <div className="space-y-6">
        <Card title="Configuration actuelle"><Suspense fallback={<p className="p-5">Chargement…</p>}><Config /></Suspense></Card>
        <Card title="Comment la modifier">
          <div className="space-y-2 p-5 text-[14px] text-gray-700">
            <p>Ces réglages sont des variables d&apos;environnement du projet Vercel (Settings → Environment Variables), à appliquer par un redéploiement.</p>
            <ul className="list-disc pl-6">
              <li><strong>simulation</strong> (par défaut) : rien ne part ; idéal tant que les adresses de l&apos;historique sont fictives.</li>
              <li><strong>test</strong> : tout part réellement, mais uniquement vers l&apos;adresse et le portable de test.</li>
              <li><strong>reel</strong> : envoi aux adhérents. À n&apos;activer qu&apos;avec de vraies adresses.</li>
            </ul>
          </div>
        </Card>
        <Card title="Envoyer un message de test"><TestForm /></Card>
      </div>
    </>
  );
}
