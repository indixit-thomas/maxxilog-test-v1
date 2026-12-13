import { Suspense } from "react";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { PasswordForm } from "@/app/(app)/mon-compte/PasswordForm";

async function Content() {
  const u = await getCurrentUser();
  return (
    <>
      {u.doitChangerMdp
        ? <p className="mb-6 bg-[#fde8ea] p-4 text-[14px] text-red">Bienvenue {u.prenom} {u.nom}. Pour sécuriser votre compte, choisissez votre propre mot de passe.</p>
        : <p className="mb-6 bg-[#eef2fb] p-4 text-[14px]">Saisissez votre mot de passe actuel puis le nouveau. <Link href={u.role === "adherent" ? "/espace/informations" : "/"} className="font-semibold underline">Retour à mon espace</Link></p>}
      <p className="text-[14px]">Identifiant : <b>{u.email}</b></p>
      <PasswordForm next={u.role === "adherent" ? "/espace" : "/"} />
    </>
  );
}

export default function Page() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f0f0f0] p-6">
      <div className="w-full max-w-[560px] bg-white p-10 shadow">
        <img src="/img/logo.png" alt="JouéClub Maxxilog" className="mb-6 h-[56px]" />
        <h1 className="mb-6 text-[22px]">Modifier mon mot de passe</h1>
        <Suspense fallback={<p>Chargement…</p>}><Content /></Suspense>
      </div>
    </main>
  );
}
