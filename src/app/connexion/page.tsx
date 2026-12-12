import { LoginForm } from "./LoginForm";

export const metadata = { title: "Connexion - JouéClub Maxxilog" };

export default function Page() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-navy px-4">
      <div className="w-full max-w-[420px] bg-white px-10 py-10 shadow-lg">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/img/logo.png" alt="JouéClub - plateforme de commande Maxxilog" className="mx-auto h-[60px]" />
        <h1 className="mt-8 text-center text-[20px] font-medium text-[#222]">Connexion</h1>
        <LoginForm />
        <p className="mt-8 text-center text-[12px] text-gray-500">Besoin d&apos;aide ? support@maxxilog.fr · 06 20 833 833</p>
      </div>
    </div>
  );
}
