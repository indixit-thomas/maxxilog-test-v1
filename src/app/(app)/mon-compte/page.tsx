import { Suspense } from "react";
import { Card, PageTitle } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { PasswordForm } from "./PasswordForm";

async function Info({ searchParams }: { searchParams: Promise<{ premier?: string }> }) {
  const [u, sp] = await Promise.all([getCurrentUser(), searchParams]);
  return (
    <div className="box-body">
      {(sp.premier || u.doitChangerMdp) && <div className="alert alert-danger">Pour sécuriser votre compte, choisissez votre propre mot de passe.</div>}
      <div className="form-group row"><label className="col-sm-3 form-control-label">Nom</label><div className="col-sm-9"><input className="form-control" value={`${u.prenom ?? ""} ${u.nom}`.trim()} disabled /></div></div>
      <div className="form-group row"><label className="col-sm-3 form-control-label">E-mail</label><div className="col-sm-9"><input className="form-control" value={u.email} disabled /></div></div>
      <div className="form-group row"><label className="col-sm-3 form-control-label">Rôle</label><div className="col-sm-9"><input className="form-control" value={u.role === "admin" ? "Administrateur" : "Adhérent"} disabled /></div></div>
      <PasswordForm orig />
    </div>
  );
}

export default function Page({ searchParams }: PageProps<"/mon-compte">) {
  return (
    <>
      <PageTitle>Mon compte</PageTitle>
      <Card title="Changer mon mot de passe">
        <div className="box-divider m-a-0" />
        <Suspense fallback={<p className="box-body">Chargement…</p>}><Info searchParams={searchParams as Promise<{ premier?: string }>} /></Suspense>
      </Card>
    </>
  );
}
