import "server-only";
import { q, today } from "./jc";
import { storesSql } from "./group-mail";

// Écran « Gestion des relances » d'origine : filtre (opération ou campagne + type d'alerte J-x), puis liste des relances.
const J = (title: string, type: number, days: number[]) => ({ title, options: days.map((d) => ({ value: `${type}_${d}`, label: `J-${d}` })) });

/** Types d'alerte « opération » (anciennes opérations hors campagne), ConstInterface d'origine. */
export const OPERATION_TYPES = [
  J("Fin de commande", 1, [30, 15, 10, 5, 4, 3, 2, 1]), J("Fin de choix livraison", 2, [15, 10, 5]), J("Fin de choix facturation", 4, [5, 1]),
];
/** Types d'alerte « campagne ». */
export const PACK_TYPES = [
  J("Fin de commande", 17, [15, 10, 5]), J("Fin de choix livraison", 18, [15, 10, 5]), J("Fin de choix facturation", 19, [15, 10, 5]),
  J("Fin de choix devis transports", 20, [15, 10, 5]), J("Fin de choix options Carte Magique", 21, [15, 10, 5]),
];
const OP_TEXT: Record<number, string> = { 1: "Fin de commande", 2: "Fin de choix livraison", 4: "Fin de choix facturation" };
const PACK_TEXT: Record<number, string> = { 17: "Fin de commande", 18: "Fin de choix livraison", 19: "Fin de choix facturation", 20: "Fin de choix devis transport", 21: "Fin de choix options Carte Magique" };
export const typeText = (scope: "op" | "pack", type: number, days: number) => {
  if (scope === "pack" && type === 16) return "Nouvelle campagne";
  const t = (scope === "op" ? OP_TEXT : PACK_TEXT)[type];
  return t ? `${t} J-${days}` : "";
};

/** Valeur « type_J » du filtre → { type, days } (null si invalide). */
export function parseType(v: string | undefined) {
  const m = /^(\d+)_(\d+)$/.exec(v ?? "");
  return m ? { type: Number(m[1]), days: Number(m[2]) } : null;
}

/** Opérations en cours (non annulées) et campagnes en cours, pour les listes du filtre. */
export async function filterChoices(day = today()) {
  const [ops, packs] = await Promise.all([
    q<{ id: number; name: string }>(`select id, name from jc.operations where operation_validity_end_date >= $1::date and not is_canceled order by operation_validity_end_date desc`, [day]),
    q<{ id: number; name: string }>(`select id, name from jc.pack where validity_start_date <= $1::date and validity_end_date >= $1::date order by id desc`, [day]),
  ]);
  return { ops, packs };
}

export type AlertRow = { id: number; adherent: string; sort: string; stores: string; is_allowed: boolean; is_forced: boolean; date: string; type_com: number; text_specific: string | null };

/** Relances d'une opération ou d'une campagne, pour un type et un J donnés (toutes dates d'envoi confondues). */
export async function filteredAlerts(scope: "op" | "pack", id: number, type: number, days: number) {
  return q<AlertRow>(
    `select a.id, concat_ws(' ', c.label, u.name, u.surnames) adherent, concat_ws(' ', u.name, u.surnames) sort, ${storesSql("u")} stores,
            a.is_allowed, a.is_forced, to_char(a.date, 'DD/MM/YYYY') date, a.type_com, a.text_specific
       from jc.alert_stack a join jc."user" u on u.id = a.user_id left join jc.civility c on c.id = u.civility_id
      where a.${scope === "op" ? "operation_id" : "pack_id"} = $1 and a.type_alert = $2 and a.nb_days = $3 ${scope === "op" ? "and a.pack_id is null" : ""}
      order by u.name, u.surnames, a.date`, [id, type, days]);
}

export const scopeName = async (scope: "op" | "pack", id: number) =>
  (await q<{ name: string }>(`select name from jc.${scope === "op" ? "operations" : "pack"} where id = $1`, [id]))[0]?.name ?? null;
