import { Suspense } from "react";
import Link from "next/link";
import { Card, PageTitle } from "@/components/ui";
import { getMember } from "@/lib/member";
import { getCompanies, getMemberInfo, getPoints, getStoreRepiquageList, getStores } from "@/lib/commande";
import { PrefsForm, Tabs } from "./Tabs";

const Field = ({ k, v }: { k: string; v: React.ReactNode }) => (
  <div className="flex gap-4 border-b border-gray-100 py-2 text-[14px]"><dt className="w-56 text-gray-500">{k}</dt><dd>{v || "–"}</dd></div>
);
const Support = () => <p className="mt-4 text-[13px] text-gray-500">Pour toute modification, merci de contacter le service support.</p>;

async function Content() {
  const m = await getMember();
  const [info, companies, stores, reps] = await Promise.all([getMemberInfo(m.jcUserId), getCompanies(m.jcUserId), getStores(m.jcUserId), getStoreRepiquageList(m.jcUserId)]);
  const points = await getPoints(stores.map((s) => s.id));
  return (
    <Tabs tabs={[
      { key: "coord", label: "Vos coordonnées", content: (
        <>
          <dl className="max-w-[760px]">
            <Field k="Identifiant adhérent" v={info.adherent_code} />
            <Field k="Civilité" v={info.civility} />
            <Field k="Nom" v={info.name} /><Field k="Prénom" v={info.surnames} />
            <Field k="Email" v={info.email} /><Field k="Téléphone" v={info.phone_number} /><Field k="Portable" v={info.cellphone} />
            <Field k="Version de catalogue" v={info.catalog_version} />
          </dl>
          <Support />
          <PrefsForm mail={info.accept_email} sms={info.accept_sms} isSub={!!info.is_substitute} substitute={info.substitute ?? ""} />
        </>
      ) },
      { key: "acces", label: "Accès au compte", content: (
        <dl className="max-w-[760px]">
          <Field k="Identifiant attribué" v={info.adherent_code} />
          <Field k="Mot de passe" v={m.asAdmin ? "– (consultation par un administrateur)" : <Link className="text-brand underline" href="/mon-compte">Modifier mon mot de passe</Link>} />
        </dl>
      ) },
      { key: "soc", label: "Sociétés et magasins", content: (
        <>
          {companies.map((c) => (
            <div key={c.id} className="mb-4">
              <p className="font-semibold">{c.name}{c.code ? ` – ${c.code}` : ""}</p>
              <ul className="ml-5 list-disc text-[14px]">{stores.filter((s) => s.company_id === c.id).map((s) => <li key={s.id}>{s.name} (code {s.code}){s.city ? ` – ${s.city}` : ""}</li>)}</ul>
            </div>
          ))}
          <Support />
        </>
      ) },
      { key: "rep", label: "Options de repiquage", content: (
        <>
          {reps.length ? (
            <table className="w-full max-w-[760px] text-[14px]"><thead className="bg-gray-50 text-left"><tr><th className="px-3 py-2">Magasin</th><th className="px-3 py-2">Repiquage adhérent</th></tr></thead>
              <tbody>{reps.map((r, i) => <tr key={i} className="border-t border-gray-100"><td className="px-3 py-2">{r.store} ({r.code})</td><td className="px-3 py-2">{r.repiquage}</td></tr>)}</tbody></table>
          ) : <p className="text-gray-500">Aucun repiquage adhérent. Les repiquages Neutre, National et Régional sont disponibles pour tous les magasins.</p>}
          <Support />
        </>
      ) },
      { key: "pdl", label: "Points de livraison", content: (
        <>
          <table className="w-full text-[14px]"><thead className="bg-gray-50 text-left"><tr><th className="px-3 py-2">Magasin</th><th className="px-3 py-2">Lieu</th><th className="px-3 py-2">Type</th><th className="px-3 py-2">Ville</th></tr></thead>
            <tbody>{points.own.map((p, i) => <tr key={i} className="border-t border-gray-100"><td className="px-3 py-2">{stores.find((s) => s.id === p.store_id)?.name}</td><td className="px-3 py-2">{p.name}</td><td className="px-3 py-2">{p.type}</td><td className="px-3 py-2">{p.zip_code} {p.city}</td></tr>)}</tbody></table>
          <Support />
        </>
      ) },
    ]} />
  );
}

export default function Informations() {
  return (
    <>
      <PageTitle>Mes informations</PageTitle>
      <Card className="mx-5"><Suspense fallback={<p className="p-5">Chargement…</p>}><Content /></Suspense></Card>
    </>
  );
}
