import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AdminAside } from "@/components/orig/AdminAside";
import { OrigShell } from "@/components/orig/OrigShell";
import { getCurrentUser } from "@/lib/auth";

async function user() {
  const u = await getCurrentUser();
  if (u.role === "adherent") redirect("/espace"); // l'administration est réservée aux administrateurs
  return { ...u, civ: u.civilite === "Madame" ? "Mme" : "M." };
}

async function AsideGreeting() {
  const u = await user();
  return <>Bonjour {u.civ}<br />{u.prenom}<br />{u.nom}</>;
}

async function HeaderGreeting() {
  const u = await user();
  return <>Bonjour {u.civilite} {u.prenom} {u.nom}</>;
}

const logout = <a href="/deconnexion"><i className="fa fa-power-off" aria-hidden="true" /> <span className="nav-text">Déconnexion</span></a>;

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <OrigShell aside={<AdminAside greeting={<Suspense fallback="Bonjour"><AsideGreeting /></Suspense>} logout={logout} />}
      greeting={<Suspense fallback="Bonjour"><HeaderGreeting /></Suspense>}>
      {children}
    </OrigShell>
  );
}
