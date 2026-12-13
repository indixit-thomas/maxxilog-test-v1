// Types et règles de calcul partagés entre le serveur et les écrans (aucun accès aux données ici).

export type Pack = {
  id: number; name: string; slug: string; description: string | null; description_step1: string | null;
  validity_start_date: string; validity_end_date: string; order_deadline: string | null;
  delivery_deadline: string | null; billing_deadline: string | null; operation_category: string | null;
  cadenced_deliveries_deadline: string | null; options_deadline: string | null;
};

export type Operation = {
  id: number; name: string; slug: string; description: string | null;
  nb_pages: number | null; format_width: number | null; format_length: number | null; weight: number | null;
  nb_by_package: number | null; nb_by_pallet: number | null; min_by_order: number | null; min_by_repiquage: number | null;
  recycling_fee: number | null; rounded_by: string | null;
  operation_validity_start_date: string | null; operation_validity_end_date: string | null;
  distributor_delivery_date: string | null;
  price_store: number; price_primary: number; price_complementary: number;
  /** grille dégressive : prix unitaire du premier palier dont la quantité totale est < to_value (sinon le dernier) */
  is_degressive: boolean; tiers: { to: number; price: number }[];
  /** paramètres de la catégorie (operation_category_config) */
  has_primary: boolean; has_complementary: boolean; cfg_no_order: boolean; has_cadenced: boolean;
  /** étape 5 : l'adhérent indique s'il veut être contacté pour les options Carte Magique */
  has_contact: boolean;
  /** visuel de couverture */
  image: string | null;
  catalog_delivery_start_date: string | null; catalog_delivery_end_date: string | null;
  catalog_validity_start_date: string | null; catalog_validity_end_date: string | null;
  /** paramètres de l'opération */
  has_repiquage: boolean; from_hq: boolean; hq_repiquage_id: number | null; hq_repiquage: string | null; is_order_not_mandatory: boolean;
};

export type Store = { id: number; code: string; name: string; city: string | null; company_id: number };
export type Repiquage = { id: number; name: string; code: string; type_name: string; min_checked: boolean };

export type Line = {
  opo_id: number; store_id: number; operation_id: number; no_order: boolean;
  rep_link_id: number | null; repiquage_id: number | null; price: number;
  qs: number; qp: number; qo: number;
};

export type Order = {
  id: number; is_draft: boolean; no_order_all: boolean; amount_repiquage: number; amount_options: number;
  updated_at: string | null; lines: Line[];
  /** étape 4 : livraison cadencée refusée, montant total du devis transport */
  cad_refuse: boolean; cad_total: number;
  /** étape 5 : contact souhaité pour les options (null tant que l'adhérent n'a pas répondu) */
  contact_required: boolean | null; contact_at: string | null;
};

export type Steps = { s1: boolean; s2: boolean; s3: boolean; s4: boolean; has4: boolean; s5: boolean; has5: boolean; validated: boolean };

/** Étape 4 : magasins ayant demandé la livraison cadencée, et leurs livraisons (semaine ISO, palettes, montant). */
export type Cadence = { opo_id: number; store_id: number; active: boolean; rows: { week: number; quantity: number; amount: number }[] };
/** Devis transport par magasin : prix selon le nombre de palettes livrées (1, 2, 3 ; au-delà, 4 × prix unitaire de la ligne « 4 »). */
export type Quotes = Record<number, Record<number, number>>;

/** Quantités imposées par le siège : zone primaire (par opération et magasin), engagement et affectation (1re opération). */
export type Quotas = { zp: Record<string, number>; eng: Record<number, number>; asg: Record<number, number> };


// ------------------------------------------------------------------ règles (OrderPackService / OrderPackValidator d'origine)
/** Arrondi au colis : au-dessus si rounded_by = « sup », sinon en dessous (peut donner 0). */
export const roundPack = (n: number, o: Pick<Operation, "nb_by_package" | "rounded_by">) => {
  const p = o.nb_by_package ?? 0;
  if (!n || p <= 1 || n % p === 0) return n;
  return (Math.floor(n / p) + (o.rounded_by === "sup" ? 1 : 0)) * p;
};

const r2 = (n: number) => Math.round(n * 100) / 100;

/** Prix unitaire dégressif pour la quantité totale de l'opération (toutes zones, tous magasins). */
export const tierPrice = (o: Pick<Operation, "tiers">, total: number) =>
  (o.tiers.find((t) => total < Number(t.to)) ?? o.tiers.at(-1))?.price ?? 0;

/** Montant d'une ligne (magasin × opération). `opTotal` : quantité totale de l'opération, pour la grille dégressive. */
export const lineAmount = (o: Operation, qs: number, qp: number, qo: number, opTotal: number) =>
  o.is_degressive ? r2((qs + qp + qo) * Number(tierPrice(o, opTotal)))
    : r2(qs * o.price_store) + r2(qp * o.price_primary) + r2(qo * o.price_complementary);

/** Le champ « zone complémentaire » n'existe que si toutes les opérations de la campagne le prévoient. */
export const complementaryEnabled = (ops: Operation[]) => ops.length > 0 && ops.every((o) => o.has_complementary);

/** Case « Je ne souhaite pas commander » : masquée en catégorie C pour un magasin engagé ; sinon selon la 1re opération. */
export const noOrderVisible = (cat: string | null, quotas: Quotas, storeId: number, ops: Operation[]) =>
  !(cat === "c" && (quotas.eng[storeId] ?? 0) > 0) && !!ops[0]?.cfg_no_order;


export type Delivery = { opo_id: number; type: number; delivery_point_id: number; quantity: number };
export type Billing = { company_id: number; amount: number };

// ------------------------------------------------------------------ étape 4 : livraison cadencée (OrderPackCalculateService d'origine)
/** Opération de la campagne qui propose la livraison cadencée (la première) : case cochée sur l'opération et dans sa catégorie, comme l'outil d'origine. */
export const cadencedOp = (ops: Operation[]) => ops.find((o) => o.has_cadenced) ?? null;

/** Nombre de palettes : quantité ÷ colisage ÷ colis par palette, arrondi au-dessus. */
export const pallets = (qty: number, o: Pick<Operation, "nb_by_package" | "nb_by_pallet">) =>
  o.nb_by_package && o.nb_by_pallet ? Math.ceil(qty / o.nb_by_package / o.nb_by_pallet) : 0;

const isoWeek = (d: Date) => {
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7));
  return Math.ceil(((t.getTime() - Date.UTC(t.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7);
};
const fr = (d: Date) => d.toISOString().slice(0, 10).split("-").reverse().join("/");

/** Semaines de livraison possibles : de la date de début à la date de fin de livraison des catalogues, semaine par semaine. */
export function deliveryWeeks(o: Pick<Operation, "catalog_delivery_start_date" | "catalog_delivery_end_date">) {
  if (!o.catalog_delivery_start_date || !o.catalog_delivery_end_date) return [];
  const start = new Date(o.catalog_delivery_start_date + "T00:00:00Z"), end = new Date(o.catalog_delivery_end_date + "T00:00:00Z");
  const weeks: { week: number; label: string }[] = [];
  const add = (d: Date) => {
    const w = isoWeek(d);
    if (weeks.some((x) => x.week === w)) return;
    const mon = new Date(d); mon.setUTCDate(d.getUTCDate() - ((d.getUTCDay() || 7) - 1));
    const sun = new Date(mon); sun.setUTCDate(mon.getUTCDate() + 6);
    weeks.push({ week: w, label: `Semaine ${w} : du ${fr(mon)} au ${fr(sun)}` });
  };
  for (const d = new Date(start); d < end; d.setUTCDate(d.getUTCDate() + 7)) add(d);
  add(end);
  return weeks;
}

/** Montant d'une livraison : gratuite la première semaine possible ; sinon selon le devis du magasin (0 sans devis). */
export const deliveryAmount = (quote: Record<number, number> | undefined, qty: number, week: number, firstWeek: number) => {
  if (!qty || !quote || week === firstWeek) return 0;
  if (qty >= 4) return quote[4] != null ? qty * Number(quote[4]) : 0;
  return Number(quote[qty] ?? 0);
};
