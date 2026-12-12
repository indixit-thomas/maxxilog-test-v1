import Link from "next/link";
import { ForgotForm } from "./ForgotForm";

export const metadata = { title: "Mot de passe oublié - JouéClub Maxxilog" };

export default function Page() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-navy px-4">
      <div className="w-full max-w-[420px] bg-white px-10 py-10 shadow-lg">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/img/logo.png" alt="JouéClub - plateforme de commande Maxxilog" className="mx-auto h-[60px]" />
        <h1 className="mt-8 text-center text-[20px] font-medium text-[#222]">Mot de passe oublié</h1>
        <p className="mt-4 text-[14px] text-gray-600">Saisissez l&apos;adresse e-mail de votre compte : vous recevrez un lien pour choisir un nouveau mot de passe.</p>
        <ForgotForm />
        <p className="mt-6 text-center text-[13px]"><Link href="/connexion" className="text-brand underline">Retour à la connexion</Link></p>
      </div>
    </div>
  );
}
