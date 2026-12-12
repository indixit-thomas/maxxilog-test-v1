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
            <button className="btn-outline px-3 py-1 text-[13px]">Voir son espace</button></form>],
      }))} />
  );
}

export default function Page() {
  return (
    <>
      <PageTitle dot={false}>Espace adhérent (test)</PageTitle>
      <Card title="Consulter l'espace d'un adhérent de l'historique">
        <p className="mx-4 mt-4 text-[14px] text-gray-600">
          Les noms, emails et téléphones sont anonymisés. Vous voyez l&apos;espace comme l&apos;adhérent, et vos saisies sont enregistrées sur sa commande.
        </p>
        <Suspense fallback={<p className="p-5">Chargement…</p>}><List /></Suspense>
      </Card>
    </>
  );
}
