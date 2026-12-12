import { Suspense } from "react";
import { FaPowerOff } from "react-icons/fa";
import { Sidebar } from "@/components/Sidebar";
import { Footer } from "@/components/ui";
import { getMember } from "@/lib/member";
import { logout } from "@/lib/auth-actions";
import { stopActAs } from "./actions";

async function Greeting() {
  const m = await getMember();
  return <span>Bonjour {m.civilite}<br />{m.prenom}<br />{m.nom}</span>;
}

async function AdminBanner() {
  const m = await getMember();
  if (!m.asAdmin) return null;
  return (
    <div className="mb-2 flex items-center justify-between gap-4 bg-amber-100 px-5 py-3 text-[14px] text-amber-900">
      <span>Vous consultez l&apos;espace de l&apos;adhérent <b>{m.prenom} {m.nom}</b> ({m.code}). Les modifications sont enregistrées en son nom.</span>
      <form action={stopActAs}><button className="font-semibold underline">Revenir à l&apos;administration</button></form>
    </div>
  );
}

export default function EspaceLayout({ children }: LayoutProps<"/espace">) {
  return (
    <div id="top">
      <Sidebar
        member
        greeting={<Suspense fallback={<span>Bonjour</span>}><Greeting /></Suspense>}
        logout={<form action={logout}><button className="flex w-full items-center gap-3 px-4 py-4 text-[14px] hover:bg-white/10"><FaPowerOff /> Déconnexion</button></form>}
      />
      <main className="ml-[240px] min-h-screen pt-6 pr-6">
        <Suspense><AdminBanner /></Suspense>
        {children}
        <Footer />
      </main>
    </div>
  );
}
