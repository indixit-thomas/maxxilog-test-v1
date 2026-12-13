"use client";
import { useActionState, useState } from "react";
import { saveStep1, type StepState } from "@/app/espace/campagnes/[slug]/actions";
import { lineAmount, roundPack, type Line, type Operation, type Quotas, type Repiquage, type Store } from "@/lib/commande-rules";
import { Feedback, eur, num } from "./common";

type Cell = { no: boolean; rep: string; qs: string; zp: boolean; qo: string };

export function Step1Form(props: {
  slug: string; editable: boolean; ops: Operation[]; stores: Store[]; repiquages: Repiquage[]; lines: Line[]; intro: string | null;
  cat: string | null; quotas: Quotas; withQo: boolean; noOrder: Record<number, boolean>;
}) {
  const { slug, editable, ops, stores, repiquages, lines, cat, quotas, withQo } = props;
  const [state, action, pending] = useActionState<StepState, FormData>(saveStep1.bind(null, slug), undefined);
  const withZp = Object.keys(quotas.zp).length > 0;
  const [cells, setCells] = useState<Record<string, Cell>>(() => {
    const init: Record<string, Cell> = {};
    for (const s of stores)
      for (const o of ops) {
        const l = lines.find((x) => x.store_id === s.id && x.operation_id === o.id);
        init[`${s.id}_${o.id}`] = {
          no: l?.no_order ?? false, rep: String(l?.repiquage_id ?? ""), zp: !!l?.qp,
          qs: cat === "d" ? String(quotas.asg[s.id] ?? 0) : l && !l.no_order && l.qs ? String(l.qs) : "",
          qo: l && !l.no_order && l.qo ? String(l.qo) : "",
        };
      }
    return init;
  });
  const set = (k: string, patch: Partial<Cell>) => setCells((c) => ({ ...c, [k]: { ...c[k], ...patch } }));

  // Estimation identique au calcul serveur : arrondi au colis champ par champ, puis prix (grille dégressive sur le total de l'opération)
  const qtys = (s: Store, o: Operation) => {
    const c = cells[`${s.id}_${o.id}`];
    if (c.no) return [0, 0, 0];
    return [roundPack(num(c.qs), o), roundPack(c.zp ? quotas.zp[`${s.id}_${o.id}`] ?? 0 : 0, o), roundPack(withQo ? num(c.qo) : 0, o)];
  };
  const opTotal = (o: Operation) => stores.reduce((a, s) => a + qtys(s, o).reduce((x, y) => x + y, 0), 0);
  const cost = (s: Store, o: Operation) => { const [a, b, c] = qtys(s, o); return lineAmount(o, a, b, c, opTotal(o)); };
  const storeBudget = (s: Store) => ops.reduce((a, o) => a + cost(s, o), 0);
  const total = stores.reduce((a, s) => a + storeBudget(s), 0);
  const dis = !editable || pending;
  const first = ops[0];

  const confirmValidate = (e: React.MouseEvent) => {
    const recap = ops.map((o) => `${o.name} : ${opTotal(o).toLocaleString("fr-FR")} ex.`).join("\n");
    if (!confirm(`Vous allez valider vos quantités et repiquages : il ne sera plus possible de les modifier par la suite.\n\n${recap}\nBudget : ${eur(total)} HT`)) e.preventDefault();
  };

  return (
    <form action={action} className="px-5 pb-6">
      {props.intro && <div className="mb-4 bg-red/10 px-4 py-3 text-[14px] text-red" dangerouslySetInnerHTML={{ __html: props.intro }} />}

      {stores.map((s) => {
        const zpTotal = ops.reduce((a, o) => a + (quotas.zp[`${s.id}_${o.id}`] ?? 0), 0);
        return (
          <div key={s.id} className="mb-6 border border-gray-200">
            <div className="bg-navy px-4 py-3 text-white">
              <p className="font-semibold">{s.name} <span className="font-normal opacity-80">– code {s.code}{s.city ? ` – ${s.city}` : ""}</span></p>
              {zpTotal > 0 && <p className="text-[13px]">Votre <b>Zone Primaire</b> pour cette opération : {zpTotal.toLocaleString("fr-FR")} exemplaires</p>}
              {(quotas.eng[s.id] ?? 0) > 0 && <p className="text-[13px]">Suite à votre engagement, merci de choisir l&apos;affectation de vos quantités obligatoires : {quotas.eng[s.id].toLocaleString("fr-FR")} exemplaires</p>}
              {(quotas.asg[s.id] ?? 0) > 0 && <p className="text-[13px]">Quantité allouée pour votre magasin : {quotas.asg[s.id].toLocaleString("fr-FR")} exemplaires</p>}
            </div>
            <table className="w-full text-[14px]">
              <thead className="bg-gray-50 text-left">
                <tr><th className="w-[40%] px-3 py-2" />{ops.map((o) => <th key={o.id} className="px-3 py-2">{o.name}</th>)}</tr>
              </thead>
              <tbody className="[&_td]:px-3 [&_td]:py-2 [&_tr]:border-t [&_tr]:border-gray-100">
                <tr>
                  <td>Choix du repiquage</td>
                  {ops.map((o) => {
                    const k = `${s.id}_${o.id}`, c = cells[k];
                    return (
                      <td key={o.id}>
                        {o.has_repiquage && !o.from_hq ? (
                          <select name={`rep_${k}`} value={c.rep} disabled={dis || c.no} onChange={(e) => set(k, { rep: e.target.value })} className="input">
                            <option value="">Choisir un repiquage</option>
                            {repiquages.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                          </select>
                        ) : <span>{o.has_repiquage && o.hq_repiquage ? o.hq_repiquage : "Repiquage neutre"}</span>}
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <td>Nombre d&apos;exemplaires à livrer en Magasin</td>
                  {ops.map((o) => {
                    const k = `${s.id}_${o.id}`, c = cells[k];
                    return (
                      <td key={o.id}>
                        <input name={`qs_${k}`} inputMode="numeric" value={c.qs} disabled={dis || c.no || cat === "d"} placeholder="0"
                          onChange={(e) => set(k, { qs: e.target.value.replace(/[^\d]/g, ""), no: false })} className="input w-32 text-right" />
                      </td>
                    );
                  })}
                </tr>
                {withZp && (
                  <tr>
                    <td>Je souhaite distribuer la Zone Primaire : je coche la case =&gt;</td>
                    {ops.map((o) => {
                      const k = `${s.id}_${o.id}`, c = cells[k], zp = quotas.zp[k] ?? 0;
                      return (
                        <td key={o.id}>
                          {zp > 0 ? (
                            <label className="flex items-center gap-2">
                              <input type="checkbox" name={`zp_${k}`} checked={c.zp} disabled={dis || c.no} onChange={(e) => set(k, { zp: e.target.checked })} className="h-4 w-4" />
                              <span className="input w-32 bg-gray-50 text-right">{c.zp ? zp.toLocaleString("fr-FR") : 0}</span>
                            </label>
                          ) : "–"}
                        </td>
                      );
                    })}
                  </tr>
                )}
                {withQo && (
                  <tr>
                    <td>Je souhaite rajouter une quantité supplémentaire en Distribution</td>
                    {ops.map((o) => {
                      const k = `${s.id}_${o.id}`, c = cells[k];
                      return (
                        <td key={o.id}>
                          <input name={`qo_${k}`} inputMode="numeric" value={c.qo} disabled={dis || c.no} placeholder="0"
                            onChange={(e) => set(k, { qo: e.target.value.replace(/[^\d]/g, ""), no: false })} className="input w-32 text-right" />
                        </td>
                      );
                    })}
                  </tr>
                )}
                {props.noOrder[s.id] && (
                  <tr>
                    <td>Je ne souhaite pas commander</td>
                    {ops.map((o) => {
                      const k = `${s.id}_${o.id}`, c = cells[k];
                      return (
                        <td key={o.id}>
                          <input type="checkbox" name={`no_${k}`} checked={c.no} disabled={dis} className="h-4 w-4"
                            onChange={(e) => set(k, e.target.checked ? { no: true, qs: cat === "d" ? c.qs : "", qo: "", zp: false } : { no: false })} />
                        </td>
                      );
                    })}
                  </tr>
                )}
                <tr className="font-semibold">
                  <td>TOTAL DES QUANTITÉS COMMANDÉES</td>
                  {ops.map((o) => <td key={o.id}>{qtys(s, o).reduce((a, b) => a + b, 0).toLocaleString("fr-FR")} ex.</td>)}
                </tr>
                <tr className="font-semibold">
                  <td>COÛT TOTAL HT</td>
                  {ops.map((o) => <td key={o.id}>{eur(cost(s, o))}</td>)}
                </tr>
              </tbody>
            </table>
            <p className="bg-gray-50 px-4 py-2 text-right font-semibold">BUDGET {s.name} : {eur(storeBudget(s))} HT</p>
          </div>
        );
      })}

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-gray-200 pt-4">
        <p className="text-[18px]">BUDGET GLOBAL : <b>{eur(total)}</b> HT</p>
        {editable && (
          <div className="flex flex-wrap gap-3">
            <button name="intent" value="draft" className="btn-outline px-5 py-3" disabled={pending}>Sauvegarder et reprendre plus tard</button>
            <button name="intent" value="validate" className="btn-solid px-6 py-3" disabled={pending} onClick={confirmValidate}>
              {pending ? "Enregistrement…" : "Valider mes quantités et repiquages"}
            </button>
          </div>
        )}
      </div>
      <p className="mt-2 text-[12px] text-gray-500">
        Les quantités sont arrondies au colis{first?.nb_by_package ? ` de ${first.nb_by_package} exemplaires` : ""} à l&apos;enregistrement.
      </p>
      <Feedback state={state} />
    </form>
  );
}
