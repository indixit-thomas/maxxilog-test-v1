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
          u.id === me.id ? <span key="a" className="text-gray-400">(vous)</span> : (
            <span key="a" className="flex gap-3">
              <ResetButton id={u.id} />
              <form action={toggleAccount}><input type="hidden" name="id" value={u.id} /><button className="text-brand underline">{u.actif ? "Désactiver" : "Réactiver"}</button></form>
            </span>)],
      }))} />
  );
}

export default function Page() {
  return (<><PageTitle dot={false}>Comptes d&apos;accès</PageTitle>
    <Card className="mt-8" title="Créer un compte"><CreateForm /></Card>
    <Card className="mt-8" title="Liste des comptes"><Suspense fallback={<p className="p-6">Chargement…</p>}><List /></Suspense></Card></>);
}
