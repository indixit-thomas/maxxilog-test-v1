"use client";
import Link from "next/link";
import { useActionState } from "react";
import { FaInfoCircle } from "react-icons/fa";
import { RichText } from "@/components/RichText";
import { savePack, type PackFormState } from "./actions";
import type { PackRow } from "@/lib/admin-packs";

const DATES: [keyof PackRow, string, string][] = [
  ["validity_start_date", "Date d'Ouverture de la campagne", "Premier jour où les adhérents peuvent commander."],
  ["order_deadline", "Date Butoir de Collecte des Commandes (Fin ÉTAPE 1)", "Dernier jour de saisie des quantités et repiquages."],
  ["delivery_deadline", "Date Butoir Collecte des livraisons (Fin ÉTAPE 2)", "Dernier jour de choix des lieux de livraison."],
  ["billing_deadline", "Date Butoir Collecte des préférence de facturation (Fin ÉTAPE 3)", "Dernier jour de répartition de la facturation."],
  ["cadenced_deliveries_deadline", "Date Butoir Collecte des livraisons cadencée (Fin ÉTAPE 4)", "Facultatif : seulement si la campagne a des livraisons cadencées."],
  ["options_deadline", "Date Butoir Collecte des options marketing (Fin ÉTAPE 5)", "Facultatif : seulement si la campagne propose des options."],
  ["validity_end_date", "Date de Clôture de la campagne", "Après cette date, la campagne passe dans l'historique."],
];

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="mx-5 mb-5 border border-gray-100">
    <h2 className="mx-3 border-b border-gray-100 py-4 text-[15px] uppercase">{title}</h2>
    <div className="px-3 py-4">{children}</div>
  </section>
);

export function PackForm({ pack, today }: { pack: PackRow | null; today: string }) {
  const [state, action, pending] = useActionState<PackFormState, FormData>(savePack.bind(null, pack?.id ?? null), undefined);
  const v = (k: keyof PackRow) => state?.values?.[k] ?? (pack?.[k] as string | null) ?? "";
  return (
    <form action={action}>
      <div className="mx-0 mb-10 h-3 bg-gray-200"><div className="h-3 w-1/2 bg-brand" /></div>
      <div className="bg-white py-5">
        <Section title="Informations pack">
          <div className="grid grid-cols-1 items-start gap-4 text-[14px] md:grid-cols-[420px_1fr]">
            <label htmlFor="name" className="pt-2">Nom de la campagne</label>
            <input id="name" name="name" defaultValue={v("name")} className="input w-full" required />
            <label htmlFor="slug" className="pt-2">Slug de la campagne</label>
            <input id="slug" name="slug" defaultValue={v("slug")} className="input w-full uppercase" required />
            <span className="pt-1">Type de campagne</span>
            <div className="flex gap-5">
              {["a", "b", "c", "d"].map((t) => (
                <label key={t} className="flex items-center gap-1"><input type="radio" name="operation_category" value={t} defaultChecked={v("operation_category") === t} /> Type {t.toUpperCase()}</label>
              ))}
            </div>
            <span className="pt-2">Description de la campagne</span>
            <RichText name="description" defaultValue={v("description")} />
            <span className="pt-2">Description de l&apos;étape 1</span>
            <RichText name="description_step1" defaultValue={v("description_step1")} />
          </div>
        </Section>
        <Section title="Informations dates butoir">
          <div className="max-w-[860px] space-y-4 text-[14px]">
            {DATES.map(([k, label, help]) => {
              const val = v(k);
              const locked = !!pack && !!val && val < today;
              return (
                <label key={k} className="block">
                  <span className="flex items-center justify-between">{label}<FaInfoCircle title={help} className="text-gray-600" /></span>
                  <input type="date" name={k} defaultValue={val} readOnly={locked} className={`input mt-1 w-full ${locked ? "bg-gray-100" : ""}`}
                    title={locked ? "Date passée : non modifiable" : undefined} />
                </label>
              );
            })}
          </div>
        </Section>
        <Section title="Sondage">
          <label className="flex items-center gap-3 text-[14px]">
            <input type="checkbox" name="is_survey_enabled" defaultChecked={state?.values ? state.values.is_survey_enabled === "on" : !!pack?.is_survey_enabled} className="h-4 w-4" />
            Activation de l&apos;étape de sondage dans le processus de commande
          </label>
          <p className="mt-2 text-[12px] text-gray-500">si off alors pas sondage dans le processus de commande</p>
        </Section>
        {state?.error && <p role="alert" className="mx-5 bg-red/10 px-4 py-3 text-[14px] text-red">{state.error}</p>}
        <div className="mx-5 mt-6 flex items-center justify-end gap-8 border-t border-gray-100 pt-6">
          <Link href="/catalogue/campagnes" className="text-[14px]">Annuler</Link>
          <button className="rounded-full bg-red px-6 py-3 text-[14px] text-white disabled:opacity-60" disabled={pending}>{pending ? "Enregistrement…" : "Enregistrer"}</button>
        </div>
      </div>
    </form>
  );
}
