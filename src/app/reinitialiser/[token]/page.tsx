import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { findToken } from "@/lib/tokens";
import { ResetForm } from "./ResetForm";

export const metadata = { title: "Nouveau mot de passe - JouéClub Maxxilog" };

async function Content({ params }: { params: Promise<{ token: string }> }) {
  await connection();
  const { token } = await params;
  const valid = await findToken(token, "password");
  if (!valid) return (
    <>
      <p className="mt-6 text-[14px] text-red">Ce lien n&apos;est plus valable (déjà utilisé ou expiré).</p>
      <p className="mt-4 text-center text-[14px]"><Link href="/mot-de-passe-oublie" className="text-brand underline">Faire une nouvelle demande</Link></p>
    </>
  );
  return <ResetForm token={token} />;
}

export default function Page({ params }: PageProps<"/reinitialiser/[token]">) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-navy px-4">
      <div className="w-full max-w-[420px] bg-white px-10 py-10 shadow-lg">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/img/logo.png" alt="JouéClub - plateforme de commande Maxxilog" className="mx-auto h-[60px]" />
        <h1 className="mt-8 text-center text-[20px] font-medium text-[#222]">Nouveau mot de passe</h1>
        <Suspense fallback={<p className="mt-6 text-center text-gray-500">Chargement…</p>}><Content params={params} /></Suspense>
      </div>
    </div>
  );
}
