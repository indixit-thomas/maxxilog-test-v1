"use client";
import { useActionState, useState } from "react";
import { saveStep4, saveStep4Plan, type StepState } from "@/app/espace/campagnes/[slug]/actions";
import { deliveryAmount, type Cadence, type Quotes } from "@/lib/commande-rules";
import { fmtNum } from "@/components/ui";
import { Feedback, eur, num } from "./common";

export type Step4Store = { opo_id: number; store_id: number; name: string; qty: number; pallets: number };

/** 4a : points de vente qui veulent la livraison cadencée (écran « Livraison cadencée » de l'outil d'origine). */
export function Step4Choose({ slug, editable, opName, stores, cadences }: {
  slug: string; editable: boolean; opName: string; stores: Step4Store[]; cadences: Cadence[];
}) {
  const [state, action, pending] = useActionState<StepState, FormData>(saveStep4.bind(null, slug), undefined);
  return (
    <form action={action} className="px-5 pb-6 text-[14px]">
      <h2 className="mb-3 text-[18px] font-semibold text-brand">Opération éligible à la livraison cadencée</h2>
      <p className="mb-2 font-semibold">› Souhaitez-vous bénéficier d&apos;une livraison cadencée en magasin (en plusieurs fois) pour l&apos;opération Catalogue {opName} ?</p>
      <p>Il s&apos;agit d&apos;une option payante qui vous sera facturée directement par notre prestataire Maxxilog.</p>
      <p>- Si vous ne souhaitez pas bénéficier de ce service, cliquez sur le bouton « Refuser et terminer ».</p>
      <p className="mb-4">- Si vous souhaitez en bénéficier, faites votre choix de points de vente concernés dans le tableau ci-dessous :</p>
      <table className="w-full max-w-[760px] border border-gray-200">
        <thead className="bg-yellow-100 text-left">
          <tr><th className="px-3 py-2">Point de vente</th><th className="px-3 py-2">Quantités commandées</th><th className="px-3 py-2 text-center">Livraison cadencée ?</th></tr>
        </thead>
        <tbody>
          {stores.map((s) => (
            <tr key={s.opo_id} className="border-t border-gray-100">
              <td className="px-3 py-2">{s.name}</td>
              <td className="px-3 py-2">{fmtNum(s.qty)} exemplaires</td>
              <td className="px-3 py-2 text-center">
                <input type="checkbox" name={`act_${s.opo_id}`} disabled={!editable || pending} aria-label={`Livraison cadencée pour ${s.name}`}
                  defaultChecked={cadences.some((c) => c.opo_id === s.opo_id && c.active)} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {editable && (
        <div className="mt-5 flex justify-center gap-4">
          <button name="intent" value="refuse" className="btn-outline px-6 py-3" disabled={pending}
            onClick={(e) => { if (!confirm("Confirmez-vous le refus de la livraison cadencée ?")) e.preventDefault(); }}>Refuser et terminer</button>
          <button name="intent" value="choose" className="btn-solid px-6 py-3" disabled={pending}>{pending ? "Enregistrement…" : "Valider"}</button>
        </div>
      )}
      <Feedback state={state} />
    </form>
  );
}

/** 4b : semaines et palettes par point de vente, avec le devis transport calculé au fur et à mesure. */
export function Step4Plan({ slug, editable, stores, weeks, quotes, cadences }: {
  slug: string; editable: boolean; stores: Step4Store[]; weeks: { week: number; label: string }[]; quotes: Quotes; cadences: Cadence[];
}) {
  const [state, action, pending] = useActionState<StepState, FormData>(saveStep4Plan.bind(null, slug), undefined);
  const firstWeek = weeks[0]?.week ?? 0;
  const init = () => Object.fromEntries(stores.flatMap((s) => {
    const rows = cadences.find((c) => c.opo_id === s.opo_id)?.rows ?? [];
    return weeks.map((_, i) => [`${s.opo_id}_${i}`, { w: String(rows[i]?.week ?? ""), n: String(rows[i]?.quantity ?? "") }]);
  }));
  const [v, setV] = useState<Record<string, { w: string; n: string }>>(init);
  const set = (k: string, patch: Partial<{ w: string; n: string }>) => setV((x) => ({ ...x, [k]: { ...x[k], ...patch } }));
  const amount = (s: Step4Store, i: number) => {
    const r = v[`${s.opo_id}_${i}`];
    return r?.w ? deliveryAmount(quotes[s.store_id], num(r.n), Number(r.w), firstWeek) : 0;
  };

  return (
    <form action={action} className="px-5 pb-6 text-[14px]">
      <h2 className="mb-4 text-[18px] font-semibold text-brand">Choisissez les cadences de livraison par points de vente</h2>
      {stores.map((s) => {
        const total = weeks.reduce((a, _, i) => a + num(v[`${s.opo_id}_${i}`]?.n), 0);
        return (
          <div key={s.opo_id} className="mb-8">
            <h3 className="border-b border-gray-200 py-2 text-[16px] font-semibold">Point de vente : {s.name}</h3>
            <p className="my-2 text-brand">› <b>Quantité initiale : {fmtNum(s.qty)} exemplaires</b> soit <b>{s.pallets} palettes</b></p>
            <table className="w-full max-w-[900px] border border-gray-200">
              <thead className="bg-gray-50 text-left">
                <tr><th className="px-3 py-2">Période de livraison en magasin</th><th className="px-3 py-2">Nombre de palette(s) à livrer</th><th className="px-3 py-2 text-right">Montant</th></tr>
              </thead>
              <tbody>
                {weeks.map((_, i) => {
                  const k = `${s.opo_id}_${i}`;
                  return (
                    <tr key={k} className="border-t border-gray-100">
                      <td className="px-3 py-2">
                        <select name={`w_${k}`} className="input w-full" disabled={!editable || pending} value={v[k]?.w ?? ""}
                          aria-label={`Semaine de la livraison ${i + 1} pour ${s.name}`}
                          onChange={(e) => set(k, e.target.value ? { w: e.target.value } : { w: "", n: "" })}>
                          <option value="">Choisir une semaine</option>
                          {weeks.map((w) => <option key={w.week} value={w.week}>{w.label}</option>)}
                        </select>
                      </td>
                      <td className="px-3 py-2">
                        <input name={`n_${k}`} inputMode="numeric" className="input w-24 text-right" disabled={!editable || pending || !v[k]?.w}
                          aria-label={`Palettes de la livraison ${i + 1} pour ${s.name}`}
                          value={v[k]?.n ?? ""} onChange={(e) => set(k, { n: e.target.value.replace(/\D/g, "") })} /> palette(s)
                      </td>
                      <td className="px-3 py-2 text-right">{v[k]?.n ? eur(amount(s, i)) : ""}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {total !== s.pallets && total > 0 && <p className="mt-2 font-semibold text-red">La quantité de palettes saisie est incorrecte ({total} / {s.pallets}).</p>}
            <p className="mt-3 text-right text-[16px] font-semibold text-brand">DEVIS POUR CE POINT DE VENTE : {eur(weeks.reduce((a, _, i) => a + amount(s, i), 0))}</p>
          </div>
        );
      })}
      {!quotes || stores.some((s) => !quotes[s.store_id]) ? (
        <p className="mb-4 text-[13px] text-gray-500">Sans devis transport enregistré pour un point de vente, ses livraisons sont affichées à 0 €.</p>
      ) : null}
      <p className="mb-4 text-[13px] text-gray-500">La livraison de la première semaine ({weeks[0]?.label}) est offerte.</p>
      {editable && (
        <div className="text-center">
          <button className="btn-solid px-7 py-3" disabled={pending}
            onClick={(e) => { if (!confirm("Confirmez-vous ce devis de livraison cadencée ?")) e.preventDefault(); }}>{pending ? "Enregistrement…" : "Valider ce devis"}</button>
        </div>
      )}
      <Feedback state={state} />
    </form>
  );
}
