import { Suspense } from "react";
import Link from "next/link";
import { FaPowerOff } from "react-icons/fa";
import { Sidebar } from "@/components/Sidebar";
import { Footer } from "@/components/ui";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { logout } from "@/lib/auth-actions";

async function Greeting() {
  const u = await getCurrentUser();
  if (u.role === "adherent") redirect("/espace"); // l'administration est réservée aux administrateurs
  const civ = u.civilite === "Madame" ? "Mme" : "M.";
  return <Link href="/mon-compte" className="hover:underline">Bonjour {civ}<br />{u.prenom}<br />{u.nom}</Link>;
}

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div id="top">
      <Sidebar
        greeting={<Suspense fallback={<span>Bonjour</span>}><Greeting /></Suspense>}
        logout={<form action={logout}><button className="flex w-full items-center gap-3 px-4 py-4 text-[14px] hover:bg-white/10"><FaPowerOff /> Déconnexion</button></form>}
      />
      <main className="ml-[240px] min-h-screen pt-6 pr-6">
        {children}
        <Footer />
      </main>
    </div>
  );
}
