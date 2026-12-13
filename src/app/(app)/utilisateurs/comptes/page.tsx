import { Suspense } from "react";
import { asc } from "drizzle-orm";
import { db, schema } from "@/db";
import { Card, PageTitle } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { requireAdmin } from "@/lib/auth";
import { toggleAccount } from "@/lib/auth-actions";
import { CreateForm, ResetButton } from "./Forms";

async function List() {
  const me = await requireAdmin();
  const rows = await db.select().from(schema.users).orderBy(asc(schema.users.nom));
  const fmt = (d: Date | null) => (d ? d.toLocaleString("fr-FR", { timeZone: "Europe/Paris" }) : "—");
  return (
    <DataTable cols={[{ label: "Nom" }, { label: "Email" }, { label: "Rôle" }, { label: "Actif" }, { label: "Dernière connexion" }, { label: "Actions", sortable: false }]}
      rows={rows.map((u) => ({
        key: u.id, search: `${u.nom} ${u.prenom} ${u.email}`, sort: [u.nom, u.email, u.role, +u.actif, u.lastLoginAt?.toISOString() ?? "", ""],
        cells: [`${u.nom} ${u.prenom ?? ""}`, u.email, u.role === "admin" ? "Administrateur" : "Adhérent", u.actif ? "Oui" : "Non", fmt(u.lastLoginAt),
          u.id === me.id ? <span key="a" className="text-muted">(vous)</span> : (
            <span key="a" className="text-nowrap">
              <ResetButton id={u.id} />
              <form action={toggleAccount} className="d-inline-block"><input type="hidden" name="id" value={u.id} />
                <button type="submit" className="btn btn-link p-a-0" title={u.actif ? "Désactiver" : "Réactiver"}><i className={`fa fa-fw ${u.actif ? "fa-ban" : "fa-check"} text-muted text-lg m-l`} /></button></form>
            </span>)],
      }))} />
  );
}

export default function Page() {
  return (<><PageTitle>Comptes d&apos;accès</PageTitle>
    <Card title="Liste des comptes"><div className="box-divider m-a-0" /><div className="table-responsive"><Suspense fallback={<p className="box-body">Chargement…</p>}><List /></Suspense></div></Card>
    <Card title="Créer un compte administrateur"><div className="box-divider m-a-0" /><div className="box-body"><CreateForm /></div></Card></>);
}
