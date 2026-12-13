"use client";
import Link from "next/link";
import { useActionState } from "react";
import { RichText } from "@/components/RichText";
import { saveOperation, type OpFormState } from "./actions";
import type { OpForm } from "@/lib/admin-operations";

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="mx-5 mb-5 border border-gray-100">
    <h2 className="mx-3 border-b border-gray-100 py-4 text-[15px] uppercase">{title}</h2>
    <div className="grid grid-cols-1 gap-4 px-3 py-4 text-[14px] md:grid-cols-3">{children}</div>
  </section>
);

export function OperationForm({ op, packId, back }: { op: Partial<OpForm>; packId: number | null; back: string }) {
  const [state, action, pending] = useActionState<OpFormState, FormData>(saveOperation.bind(null, op.id ?? null, packId), undefined);
  const v = (k: keyof OpForm) => state?.values?.[k] ?? (op[k] == null ? "" : String(op[k]));
  const checked = (k: keyof OpForm) => (state?.values ? state.values[k] === "on" : !!op[k]);
  const field = (k: keyof OpForm, label: string, type = "text", extra = "") => (
    <label className="block">{label}<input name={k} type={type} defaultValue={v(k)} step={type === "number" ? "any" : undefined} className={`input mt-1 w-full ${extra}`} /></label>
  );
  const flag = (k: keyof OpForm, label: string) => (
    <label className="flex items-center gap-2"><input type="checkbox" name={k} defaultChecked={checked(k)} className="h-4 w-4" />{label}</label>
  );
  return (
    <form action={action} className="bg-white py-5">
      <Section title="Opération">
        {field("name", "Nom de l'opération")}
        {field("slug", "Slug de l'opération", "text", "uppercase")}
        <div />
        <div className="md:col-span-3">Description<div className="mt-1"><RichText name="description" defaultValue={v("description")} /></div></div>
        {field("operation_validity_start_date", "Début de validité du catalogue", "date")}
        {field("operation_validity_end_date", "Fin de validité du catalogue", "date")}
        {field("distributor_delivery_date", "Livraison distributeurs", "date")}
      </Section>
      <Section title="Visuel de couverture">
        <div>
          {op.image
            ? <img src={`/visuels/${encodeURIComponent(op.image)}`} alt={`Couverture ${op.name ?? ""}`} className="max-h-[220px] border border-gray-100" />
            : <p className="text-gray-500">Aucun visuel pour l&apos;instant.</p>}
        </div>
        <div className="md:col-span-2 space-y-3">
          <label className="block">{op.image ? "Remplacer le visuel" : "Ajouter un visuel"} (JPEG, PNG ou WebP, 4 Mo maximum)
            <input type="file" name="image_file" accept="image/jpeg,image/png,image/webp" className="mt-1 block w-full" />
          </label>
          {op.image && <label className="flex items-center gap-2"><input type="checkbox" name="image_remove" className="h-4 w-4" />Retirer le visuel</label>}
        </div>
      </Section>
      <Section title="Caractéristiques techniques">
        {field("nb_pages", "Nombre de pages", "number")}
        {field("format_width", "Largeur (mm)", "number")}
        {field("format_length", "Longueur (mm)", "number")}
        {field("format_thickness", "Épaisseur", "number")}
        {field("weight", "Poids (g)", "number")}
        {field("recycling_fee", "Taxe recyclage", "number")}
        {field("nb_by_package", "Colisage (ex. par colis)", "number")}
        {field("nb_by_pallet", "Exemplaires par palette", "number")}
        <div />
        {field("min_by_order", "Minimum de commande (ex.)", "number")}
        {field("min_by_repiquage", "Minimum par repiquage (ex.)", "number")}
      </Section>
      <Section title="Prix unitaires HT">
        {field("price_store", "Prix magasin (€ / ex.)", "number")}
        {field("price_primary", "Prix zone primaire (€ / ex.)", "number")}
        {field("price_complementary", "Prix zone complémentaire (€ / ex.)", "number")}
      </Section>
      <Section title="Règles de commande">
        {flag("has_repiquage", "Repiquage proposé")}
        {flag("is_repiquage_from_hq", "Repiquage géré par le siège")}
        {flag("is_order_not_mandatory", "Commande non obligatoire")}
        {flag("is_primary_area", "Quantité zone primaire")}
        {flag("complementary_quantity", "Quantité zone complémentaire")}
        {flag("has_cadenced_deliveries", "Livraisons cadencées")}
        {flag("is_contact_for_options_enabled", "Étape 5 : contact pour les options Carte Magique")}
      </Section>
      {state?.error && <p role="alert" className="mx-5 bg-red/10 px-4 py-3 text-[14px] text-red">{state.error}</p>}
      <div className="mx-5 mt-6 flex items-center justify-end gap-8 border-t border-gray-100 pt-6">
        <Link href={back} className="text-[14px]">Annuler</Link>
        <button className="rounded-full bg-red px-6 py-3 text-[14px] text-white disabled:opacity-60" disabled={pending}>{pending ? "Enregistrement…" : "Enregistrer"}</button>
      </div>
    </form>
  );
}
