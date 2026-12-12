import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FaPlusCircle, FaPencilAlt } from "react-icons/fa";
import { PageTitle } from "@/components/ui";
import { getPack } from "@/lib/admin-packs";
import { getPackOperations } from "@/lib/admin-operations";
import { detachOperation } from "../../../operations/actions";

async function Content({ params, searchParams }: { params: PageProps<"/catalogue/campagnes/[id]/operations">["params"]; searchParams: PageProps<"/catalogue/campagnes/[id]/operations">["searchParams"] }) {
  const { id } = await params;
  const { nouvelle } = await searchParams;
  const pack = await getPack(Number(id));
  if (!pack) notFound();
  const ops = await getPackOperations(pack.id);
  return (
    <>
      <div className="mb-10 h-3 bg-gray-200"><div className="h-3 w-full bg-brand" /></div>
      <div className="bg-white px-5 py-6">
        {nouvelle && <p className="mb-4 bg-teal/10 px-4 py-3 text-[14px]">Campagne créée et proposée à tous les adhérents actifs. Ajoutez maintenant ses opérations (catalogues).</p>}
        <p className="mb-6 flex flex-wrap items-center gap-4 text-[16px]">
          <span className="badge-red">{pack.slug}</span>{pack.name}
          <Link href={`/catalogue/campagnes/${pack.id}`} className="text-[14px] text-brand underline">Modifier les informations de la campagne</Link>
        </p>
        <table className="w-full text-[14px]">
          <thead className="bg-gray-50 text-left"><tr><th className="px-3 py-2">Slug</th><th className="px-3 py-2">Opération</th><th className="px-3 py-2">Prix magasin</th>
            <th className="px-3 py-2">Prix zone compl.</th><th className="px-3 py-2">Colisage</th><th className="px-3 py-2">Minimum</th><th className="px-3 py-2">Actions</th></tr></thead>
          <tbody>
            {ops.map((o) => (
              <tr key={o.id} className="border-t border-gray-100">
                <td className="px-3 py-2">{o.slug}</td><td className="px-3 py-2">{o.name}{o.is_master && <span className="ml-2 text-[12px] text-gray-500">(principale)</span>}</td>
                <td className="px-3 py-2">{o.price_store ?? "–"} €</td><td className="px-3 py-2">{o.price_complementary ?? "–"} €</td>
                <td className="px-3 py-2">{o.nb_by_package}</td><td className="px-3 py-2">{o.min_by_order || "–"}</td>
                <td className="px-3 py-2">
                  <span className="flex items-center gap-4">
                    <Link href={`/catalogue/operations/${o.id}`} title="Modifier" className="text-[#f5b800]"><FaPencilAlt /></Link>
                    <form action={detachOperation}><input type="hidden" name="pack_id" value={pack.id} /><input type="hidden" name="operation_id" value={o.id} />
                      <button className="text-[13px] text-gray-500 underline" title="Seulement si aucune commande ne l'utilise">Retirer</button></form>
                  </span>
                </td>
              </tr>
            ))}
            {!ops.length && <tr><td colSpan={7} className="px-3 py-6 text-center text-gray-500">Aucune opération pour l&apos;instant.</td></tr>}
          </tbody>
        </table>
        <div className="mt-6 flex justify-between">
          <Link href={`/catalogue/operations/nouvelle?campagne=${pack.id}`} className="btn-outline text-[14px]"><FaPlusCircle /> Ajouter une opération</Link>
          <Link href="/catalogue/campagnes" className="rounded-full bg-red px-6 py-3 text-[14px] text-white">Terminer</Link>
        </div>
      </div>
    </>
  );
}

export default function Page(props: PageProps<"/catalogue/campagnes/[id]/operations">) {
  return (
    <>
      <PageTitle dot={false}>Campagne - Opérations</PageTitle>
      <Suspense fallback={<p className="px-5">Chargement…</p>}><Content params={props.params} searchParams={props.searchParams} /></Suspense>
    </>
  );
}
