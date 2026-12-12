import { Suspense } from "react";
import { Card, PageTitle } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { PasswordForm } from "./PasswordForm";

async function Info({ searchParams }: { searchParams: Promise<{ premier?: string }> }) {
  const [u, sp] = await Promise.all([getCurrentUser(), searchParams]);
  return (
    <div className="p-6 text-[14px]">
      {(sp.premier || u.doitChangerMdp) && <p className="mb-6 bg-[#fde8ea] p-4 text-red">Pour sécuriser votre compte, choisissez votre propre mot de passe.</p>}
      <p><b>{u.prenom} {u.nom}</b> — {u.email} — {u.role === "admin" ? "Administrateur" : "Adhérent"}</p>
      <PasswordForm />
    </div>
  );
}

export default function Page({ searchParams }: PageProps<"/mon-compte">) {
  return (<><PageTitle dot={false}>Mon compte</PageTitle>
    <Card title="Changer mon mot de passe"><Suspense fallback={<p className="p-6">Chargement…</p>}><Info searchParams={searchParams as Promise<{ premier?: string }>} /></Suspense></Card></>);
}
