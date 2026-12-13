import { Suspense } from "react";
import { Card, PageTitle } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { listMembers } from "@/lib/admin-jc";
import { startActAs } from "@/app/espace/actions";

async function List() {
  const rows = await listMembers();
  return (
    <DataTable cols={["Code adhérent", "Nom", "Prénom", "Sociétés", "Magasins", "Commandes", ""].map((label) => ({ label }))}
      rows={rows.map((r) => ({
        key: r.id, search: `${r.adherent_code} ${r.name} ${r.surnames}`,
        sort: [r.adherent_code, r.name, r.surnames, r.companies, r.stores, r.orders, ""],
        cells: [r.adherent_code, r.name, r.surnames, r.companies, r.stores, r.orders,
          <form key="f" action={startActAs}><input type="hidden" name="jc_user_id" value={r.id} />
            <button type="submit" className="btn btn-link p-a-0" title="Voir son espace"><i className="fa fa-fw fa-eye text-muted text-lg m-l" /></button></form>],
      }))} />
  );
}

export default function Page() {
  return (
    <>
      <PageTitle>Espace adhérent (test)</PageTitle>
      <Card title="Consulter l'espace d'un adhérent de l'historique">
        <div className="box-divider m-a-0" />
        <p className="box-body m-b-0 text-muted">
          Les noms, emails et téléphones sont anonymisés. Vous voyez l&apos;espace comme l&apos;adhérent, et vos saisies sont enregistrées sur sa commande.
        </p>
        <div className="table-responsive"><Suspense fallback={<p className="box-body">Chargement…</p>}><List /></Suspense></div>
      </Card>
    </>
  );
}
