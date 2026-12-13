// Types et règles de calcul partagés entre le serveur et les écrans (aucun accès aux données ici).

export type Pack = {
  id: number; name: string; slug: string; description: string | null; description_step1: string | null;
  validity_start_date: string; validity_end_date: string; order_deadline: string | null;
  delivery_deadline: string | null; billing_deadline: string | null; operation_category: string | null;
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
  has_primary: boolean; has_complementary: boolean; cfg_no_order: boolean;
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
};

export type Steps = { s1: boolean; s2: boolean; s3: boolean; validated: boolean };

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
