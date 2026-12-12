"use client";
import Link from "next/link";
import { useActionState } from "react";
import { createCampagne, updateCampagne } from "./actions";

type Values = Partial<Record<"id" | "nom" | "slug" | "dateDebut" | "dateFin" | "clotureCommande" | "clotureLivraison" | "clotureFacturation" | "clotureDevis" | "opSlug" | "opNom" | "quantiteN1", string | number | null>>;

function Field({ label, name, type = "text", v, required, hint }: { label: string; name: string; type?: string; v?: string | number | null; required?: boolean; hint?: string }) {
  return (
    <label className="block text-[14px]">
      {label}{required && <span className="text-red"> *</span>}
      <input name={name} type={type} defaultValue={v ?? ""} required={required} className="input mt-1 block w-full" />
      {hint && <span className="text-[12px] text-gray-500">{hint}</span>}
    </label>
  );
}

export function CampagneForm({ values = {} }: { values?: Values }) {
  const edit = !!values.id;
  const [state, action, pending] = useActionState(edit ? updateCampagne : createCampagne, undefined);
  const v: Values = { ...values, ...state?.values };
  return (
    <form action={action} className="max-w-[900px] space-y-8 p-8">
      {edit && <input type="hidden" name="id" value={values.id!} />}
      <fieldset className="grid grid-cols-2 gap-5">
        <legend className="mb-4 text-[16px] font-medium text-brand">Campagne</legend>
        <Field label="Nom" name="nom" v={v.nom} required />
        <Field label="Slug" name="slug" v={v.slug} required hint="Code court, ex. 27CAMPNOEL" />
        <Field label="Date de début" name="dateDebut" type="date" v={v.dateDebut} required />
        <Field label="Date de fin" name="dateFin" type="date" v={v.dateFin} required />
      </fieldset>
      <fieldset className="grid grid-cols-2 gap-5">
        <legend className="mb-4 text-[16px] font-medium text-brand">Clôture des étapes</legend>
        <Field label="Étape 1 : commandes" name="clotureCommande" type="date" v={v.clotureCommande} />
        <Field label="Étape 2 : livraisons" name="clotureLivraison" type="date" v={v.clotureLivraison} />
        <Field label="Étape 3 : facturation" name="clotureFacturation" type="date" v={v.clotureFacturation} />
        <Field label="Étape 4 : devis transport" name="clotureDevis" type="date" v={v.clotureDevis} />
      </fieldset>
      <fieldset className="grid grid-cols-2 gap-5">
        <legend className="mb-4 text-[16px] font-medium text-brand">Opération (catalogue)</legend>
        <Field label="Slug de l'opération" name="opSlug" v={v.opSlug} hint="ex. 27OPNOEL" />
        <Field label="Nom de l'opération" name="opNom" v={v.opNom} hint="ex. 2027 NOEL" />
        <Field label="Quantité N-1 (exemplaires)" name="quantiteN1" type="number" v={v.quantiteN1} />
      </fieldset>
      {state?.error && <p role="alert" className="text-red">{state.error}</p>}
      <div className="flex items-center gap-6">
        <button disabled={pending} className="btn-solid disabled:opacity-60">{pending ? "Enregistrement…" : edit ? "Enregistrer" : "Créer la campagne"}</button>
        <Link href="/catalogue/campagnes" className="text-brand underline">Annuler</Link>
      </div>
    </form>
  );
}
