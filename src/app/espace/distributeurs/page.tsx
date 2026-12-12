import { Suspense } from "react";
import { Card, PageTitle } from "@/components/ui";
import { getMember } from "@/lib/member";
import { getStores } from "@/lib/commande";
import { q } from "@/lib/jc";

async function List() {
  const m = await getMember();
  const stores = await getStores(m.jcUserId);
  const rows = await q<{ store: string; name: string; address: string | null; zip_code: string | null; city: string | null }>(
    `select s.name store, dp.name, dp.address, dp.zip_code, dp.city from jc.delivery_points dp
       join jc.delivery_point_type t on t.id = dp.delivery_point_type_id and t.label = 'Distributeur'
       join jc.delivery_point_store dps on dps.delivery_point_id = dp.id join jc.stores s on s.id = dps.store_id
      where dp.is_active and s.id = any($1::bigint[]) order by s.name, dp.name`, [stores.map((s) => s.id)]);
  if (!rows.length) return <p className="p-5 text-gray-500">Aucun distributeur n&apos;est rattaché à vos magasins.</p>;
  return (
    <table className="w-full text-[14px]">
      <thead className="bg-gray-50 text-left"><tr><th className="px-4 py-2">Magasin</th><th className="px-4 py-2">Distributeur</th><th className="px-4 py-2">Adresse</th></tr></thead>
      <tbody>{rows.map((r, i) => (
        <tr key={i} className="border-t border-gray-100"><td className="px-4 py-2">{r.store}</td><td className="px-4 py-2">{r.name}</td>
          <td className="px-4 py-2">{[r.address, `${r.zip_code ?? ""} ${r.city ?? ""}`.trim()].filter(Boolean).join(", ")}</td></tr>
      ))}</tbody>
    </table>
  );
}

export default function Distributeurs() {
  return (
    <>
      <PageTitle>Distributeurs</PageTitle>
      <Card title="Distributeurs rattachés à vos magasins" className="mx-5">
        <Suspense fallback={<p className="p-5">Chargement…</p>}><List /></Suspense>
        <p className="p-5 text-[13px] text-gray-500">Pour toute modification, merci de contacter le service support.</p>
      </Card>
    </>
  );
}
