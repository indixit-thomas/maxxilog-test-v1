import { Suspense } from "react";
import { connection } from "next/server";
import { PageTitle } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { appUrl, messagingConfig } from "@/lib/messaging";
import { ModeBanner } from "../parts";
import { TestForm } from "./TestForm";

function Box({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="padding">
      <div className="box">
        <div className="box-header row"><div className="col-md-6"><h2>{title}</h2></div><div className="col-md-6 text-right" /></div>
        <div className="box-divider m-a-0" />
        <div className="box-body">{children}</div>
      </div>
    </div>
  );
}

async function Config() {
  await connection();
  await requireAdmin();
  const c = messagingConfig();
  const yes = (v: unknown, txt?: string) => (v ? <span className="text-green">{txt ?? "Oui"}</span> : <span className="text-danger">Non configuré</span>);
  return (
    <table className="table"><tbody>
      <tr><th>Mode (MESSAGES_MODE)</th><td><strong>{c.mode}</strong></td></tr>
      <tr><th>Brevo (BREVO_API_KEY), e-mails et SMS</th><td>{yes(c.brevo, "Configuré")}</td></tr>
      <tr><th>Expéditeur e-mail (MAIL_FROM)</th><td>{c.from}</td></tr>
      <tr><th>Expéditeur SMS (SMS_SENDER)</th><td>{c.smsSender}</td></tr>
      <tr><th>Adresse de test (MESSAGES_TEST_EMAIL)</th><td>{c.testEmail ?? "—"}</td></tr>
      <tr><th>Portable de test (MESSAGES_TEST_PHONE)</th><td>{c.testPhone ?? "—"}</td></tr>
      <tr><th>Adresse du site dans les liens</th><td>{appUrl()}</td></tr>
    </tbody></table>
  );
}

export default function Page() {
  return (
    <>
      <PageTitle>Paramètres d&apos;envoi</PageTitle>
      <Box title="Configuration actuelle">
        <Suspense fallback={null}><ModeBanner /></Suspense>
        <Suspense fallback={<p>Chargement…</p>}><Config /></Suspense>
      </Box>
      <Box title="Comment la modifier">
        <p>Ces réglages sont des variables d&apos;environnement du projet Vercel (Settings → Environment Variables), à appliquer par un redéploiement.</p>
        <ul>
          <li><strong>simulation</strong> (par défaut) : rien ne part ; idéal tant que les adresses de l&apos;historique sont fictives.</li>
          <li><strong>test</strong> : tout part réellement, mais uniquement vers l&apos;adresse et le portable de test.</li>
          <li><strong>reel</strong> : envoi aux adhérents. À n&apos;activer qu&apos;avec de vraies adresses.</li>
        </ul>
      </Box>
      <Box title="Envoyer un message de test"><TestForm /></Box>
    </>
  );
}
