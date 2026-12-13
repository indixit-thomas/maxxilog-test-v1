import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPack } from "@/lib/admin-packs";
import { getPackOperations } from "@/lib/admin-operations";
import { detachOperation } from "../../../operations/actions";
import { WizardTitle } from "../../WizardTitle";

async function Content({ params, searchParams }: { params: PageProps<"/catalogue/campagnes/[id]/operations">["params"]; searchParams: PageProps<"/catalogue/campagnes/[id]/operations">["searchParams"] }) {
  const { id } = await params;
  const { nouvelle } = await searchParams;
  const pack = await getPack(Number(id));
  if (!pack) notFound();
  const ops = await getPackOperations(pack.id);
  return (
    <div className="padding">
      {nouvelle && <div className="alert alert-success">Campagne créée et proposée à tous les adhérents actifs. Ajoutez maintenant ses opérations (catalogues).</div>}
      <div className="box">
        <div className="box-header">
          <h3><span className="label danger m-r-sm">{pack.slug}</span>{pack.name}</h3>
          <small><Link href={`/catalogue/campagnes/${pack.id}`}>Modifier les informations de la campagne</Link></small>
        </div>
        <div className="box-divider m-a-0" />
        <div className="box-body p-v-md">
          <div className="table-responsive">
            <table className="table table-striped b-t b-b">
              <thead><tr><th>Slug</th><th>Opération</th><th>Prix magasin</th><th>Prix zone compl.</th><th>Nbr ex. par paquet</th><th>Minimum</th><th>Actions</th></tr></thead>
              <tbody>
                {ops.map((o) => (
                  <tr key={o.id}>
                    <td>{o.slug}</td>
                    <td>{o.name}{o.is_master && <small className="text-muted"> (principale)</small>}</td>
                    <td>{o.price_store ?? "–"} €</td><td>{o.price_complementary ?? "–"} €</td>
                    <td>{o.nb_by_package}</td><td>{o.min_by_order || "–"}</td>
                    <td style={{ whiteSpace: "nowrap" }}>
                      <Link className="edit" href={`/catalogue/operations/${o.id}`} title="Modifier"><i className="fa fa-fw fa-pencil text-warn text-lg" /></Link>
                      <form action={detachOperation} style={{ display: "inline" }}>
                        <input type="hidden" name="pack_id" value={pack.id} /><input type="hidden" name="operation_id" value={o.id} />
                        <button style={{ border: 0, background: "none", padding: 0, cursor: "pointer", verticalAlign: "baseline" }} title="Retirer de la campagne (seulement si aucune commande ne l'utilise)"><i className="fa fa-fw fa-trash text-danger text-lg" /></button>
                      </form>
                    </td>
                  </tr>
                ))}
                {!ops.length && <tr><td colSpan={7} className="text-center text-muted">Aucune opération pour l&apos;instant.</td></tr>}
              </tbody>
            </table>
          </div>
          <p className="m-t-md"><Link className="btn btn-bleu-bordure" href={`/catalogue/operations/nouvelle?campagne=${pack.id}`}><i className="fa fa-plus-circle" />Ajouter une opération</Link></p>
        </div>
      </div>
      <div className="modal-footer">
        <Link href={`/catalogue/campagnes/${pack.id}`}><button className="btn dark-white p-x-md" type="button">Retour</button></Link>
        <Link href="/catalogue/campagnes"><button className="btn danger p-x-md" type="button">Terminer</button></Link>
      </div>
    </div>
  );
}

export default function Page(props: PageProps<"/catalogue/campagnes/[id]/operations">) {
  return (
    <>
      <WizardTitle progress={40}>Campagne - Opérations</WizardTitle>
      <Suspense fallback={<p className="p-a">Chargement…</p>}><Content params={props.params} searchParams={props.searchParams} /></Suspense>
    </>
  );
}
