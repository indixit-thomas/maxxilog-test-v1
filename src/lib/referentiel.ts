import "server-only";
import { requireAdmin } from "./auth";
import { q, tx } from "./jc";

// Référentiel (sociétés, magasins, points de livraison, repiquages) sur le modèle d'origine.
// Une description par écran : champs du formulaire, colonnes de la liste, liaison éventuelle avec des magasins.

export type Field = {
  name: string; label: string; type: "text" | "textarea" | "bool" | "select" | "email";
  required?: boolean; options?: "companies" | "dp_types" | "rep_types" | "civilities" | "opt_cats"; help?: string;
  /** liste fixe de valeurs (au lieu d'une table) */
  choices?: { id: string; label: string }[];
};
export type Entity = {
  slug: string; table: string; title: string; singular: string; fields: Field[];
  /** colonnes calculées affichées en plus dans la liste */
  extra: { key: string; label: string; sql: string }[];
  /** table de liaison avec les magasins (codes magasins saisis dans le formulaire) */
  storeLink?: { table: string; col: string };
  defaults: Record<string, unknown>;
  /** champ identifiant unique (« code » par défaut), utilisé aussi par l'import */
  key?: string;
  /** la table n'a pas de colonnes created_at / updated_at */
  noTimestamps?: boolean;
  /** filtre des lignes de la table (SQL sur l'alias t) */
  where?: string;
  /** liste, comme l'écran d'origine : titre, colonnes (clé de ligne), libellés des liens d'en-tête */
  list: {
    h1: string; h2: string; cols: { label: string; key: string; kind?: "bool" | "switch" | "html" | "price" }[];
    add?: string; exportLabel?: string; importLabel?: string; icon: "fa-search" | "fa-edit" | "fa-pencil";
    /** mise en page « bandeau + bouton » (options, types d'options) au lieu de l'encadré à en-tête */
    band?: boolean;
  };
};
const keyOf = (e: Entity) => e.key ?? "code";
const hasActive = (e: Entity) => e.fields.some((f) => f.name === "is_active");

const STORE_LINK_FIELD: Field = { name: "store_codes", label: "Magasins rattachés (codes, séparés par des espaces ou des virgules)", type: "textarea" };

const ENTITIES: Record<string, Entity> = {
  societes: {
    slug: "societes", table: "companies", title: "Gestion des sociétés", singular: "une société",
    fields: [
      { name: "code", label: "Code", type: "text", required: true },
      { name: "name", label: "Raison sociale", type: "text", required: true },
      { name: "siren", label: "SIREN", type: "text", required: true },
      { name: "is_active", label: "Active", type: "bool" },
      { name: "comment", label: "Commentaire", type: "textarea" },
    ],
    extra: [
      { key: "nb_stores", label: "Magasins", sql: "(select count(*) from jc.stores s where s.company_id = t.id and s.is_active)" },
      { key: "zone", label: "Zone géographique", sql: "(select x.label from jc.country x where x.id = t.country_id)" },
      { key: "referent", label: "Référent", sql: `coalesce((select u.adherent_code || ' - ' || u.name || ' ' || u.surnames from jc."user" u where u.id = t.referent_id), '-')` },
      { key: "members", label: "Adhérents", sql: `(select string_agg(u.name || ' ' || u.surnames, ', ') from jc.user_company uc join jc."user" u on u.id = uc.user_id where uc.company_id = t.id)` },
    ],
    defaults: { origin: 0, is_active: true },
    list: { h1: "Gestion des sociétés", h2: "Gestion des sociétés", icon: "fa-search", add: "Ajouter une société", exportLabel: "Export des sociétés", importLabel: "Import - Mise à jour des sociétés",
      cols: [{ label: "Id société", key: "code" }, { label: "Siren", key: "siren" }, { label: "Nom", key: "name" }, { label: "Zone géographique", key: "zone" },
        { label: "Référent", key: "referent" }, { label: "Actif", key: "is_active", kind: "bool" }] },
  },
  magasins: {
    slug: "magasins", table: "stores", title: "Gestion des magasins", singular: "un magasin",
    fields: [
      { name: "code", label: "Code", type: "text", required: true },
      { name: "name", label: "Dénomination", type: "text", required: true },
      { name: "company_id", label: "Société", type: "select", options: "companies", required: true },
      { name: "siret", label: "SIRET", type: "text" },
      { name: "address", label: "Adresse", type: "text", required: true },
      { name: "zip_code", label: "Code postal", type: "text", required: true },
      { name: "city", label: "Ville", type: "text", required: true },
      { name: "phone_number", label: "Téléphone", type: "text" },
      { name: "email", label: "E-mail", type: "email" },
      { name: "open_hours", label: "Horaires d'ouverture", type: "text" },
      { name: "is_main", label: "Magasin principal de la société", type: "bool" },
      { name: "is_active", label: "Actif", type: "bool" },
      { name: "comment", label: "Commentaire", type: "textarea" },
    ],
    extra: [{ key: "company", label: "Société", sql: "(select c.name from jc.companies c where c.id = t.company_id)" }, { key: "fax_list", label: "Fax", sql: "t.fax" }],
    defaults: { origin: 0, utc: "UTC+1", old_code: "", is_active: true, is_main: false, siret: "", phone_number: "" },
    list: { h1: "Gestion des magasins", h2: "Gestion des magasins", icon: "fa-search", add: "Ajouter un magasin", exportLabel: "Export des magasins", importLabel: "Import - Mise à jour des magasins",
      cols: [{ label: "Code", key: "code" }, { label: "Siret", key: "siret" }, { label: "Dénomination", key: "name" }, { label: "Adresse", key: "address" },
        { label: "Code postal", key: "zip_code" }, { label: "Ville", key: "city" }, { label: "Téléphone", key: "phone_number" }, { label: "Fax", key: "fax_list" }] },
  },
  "points-de-livraison": {
    slug: "points-de-livraison", table: "delivery_points", title: "Gestion des points de livraison", singular: "un point de livraison",
    fields: [
      { name: "code", label: "Code", type: "text", required: true },
      { name: "name", label: "Nom", type: "text", required: true },
      { name: "delivery_point_type_id", label: "Type", type: "select", options: "dp_types", required: true },
      { name: "pdl_company", label: "Société du point de livraison", type: "text" },
      { name: "address", label: "Adresse", type: "text", required: true },
      { name: "zip_code", label: "Code postal", type: "text", required: true },
      { name: "city", label: "Ville", type: "text", required: true },
      { name: "contact_name", label: "Contact", type: "text" },
      { name: "phone_number", label: "Téléphone", type: "text" },
      { name: "is_active", label: "Actif", type: "bool" },
      { name: "comment", label: "Commentaire", type: "textarea" },
      STORE_LINK_FIELD,
    ],
    extra: [
      { key: "type", label: "Type", sql: "(select label from jc.delivery_point_type x where x.id = t.delivery_point_type_id)" },
      { key: "store_codes", label: "Magasins", sql: "(select string_agg(s.code, ' ' order by s.code) from jc.delivery_point_store l join jc.stores s on s.id = l.store_id where l.delivery_point_id = t.id)" },
      { key: "store_names", label: "Magasins concernés", sql: "(select string_agg(s.name, ', ' order by s.name) from jc.delivery_point_store l join jc.stores s on s.id = l.store_id where l.delivery_point_id = t.id)" },
    ],
    storeLink: { table: "delivery_point_store", col: "delivery_point_id" },
    defaults: { origin: 0, is_active: true, pdl_company: "" },
    list: { h1: "Gestion des points de livraison", h2: "Liste des points de livraison", icon: "fa-edit", add: "Ajouter un point de livraison", exportLabel: "Export des points de livraison",
      importLabel: "Import - Mise à jour des points de livraison",
      cols: [{ label: "Type", key: "type" }, { label: "Nom du PDL", key: "name" }, { label: "Magasins concernés", key: "store_names" }, { label: "Adresse", key: "address" },
        { label: "CP", key: "zip_code" }, { label: "Ville", key: "city" }] },
  },
  repiquages: {
    slug: "repiquages", table: "repiquages", title: "Gestion des repiquages", singular: "un repiquage",
    fields: [
      { name: "code", label: "Code", type: "text", required: true },
      { name: "name", label: "Libellé", type: "text", required: true },
      { name: "repiquage_type_id", label: "Type de repiquage", type: "select", options: "rep_types", required: true },
      { name: "is_for_all", label: "Proposé à tous les magasins", type: "bool" },
      { name: "is_active", label: "Actif", type: "bool" },
      STORE_LINK_FIELD,
    ],
    extra: [
      { key: "type", label: "Type", sql: "(select name from jc.repiquage_types x where x.id = t.repiquage_type_id)" },
      { key: "store_codes", label: "Magasins", sql: "(select string_agg(s.code, ' ' order by s.code) from jc.repiquages_stores l join jc.stores s on s.id = l.store_id where l.repiquage_id = t.id)" },
      { key: "store_names", label: "Magasins concernés", sql: "case when t.is_for_all then '' else (select string_agg(s.name, ' - ' order by s.name) from jc.repiquages_stores l join jc.stores s on s.id = l.store_id where l.repiquage_id = t.id) end" },
    ],
    storeLink: { table: "repiquages_stores", col: "repiquage_id" },
    defaults: { origin: 0, is_active: true, is_for_all: false },
    list: { h1: "Gestion des repiquages", h2: "Liste des repiquages", icon: "fa-edit", add: "Ajouter un repiquage", exportLabel: "Export des repiquages", importLabel: "Import - Mise à jour des repiquages",
      cols: [{ label: "Code repiquage", key: "code" }, { label: "Nom repiquage", key: "name" }, { label: "Pour tous les Magasins", key: "is_for_all", kind: "bool" },
        { label: "Magasins concernés", key: "store_names" }, { label: "Actif", key: "is_active", kind: "switch" }] },
  },
  "contacts-externes": {
    slug: "contacts-externes", table: "\"user\"", title: "Liste des contacts externes", singular: "un contact externe", key: "username",
    where: `t.roles similar to '%(ROLE_ADMIN|ROLE_PRINTER|ROLE_GENERALSERVICE)%'`,
    fields: [
      { name: "civility_id", label: "Civilité", type: "select", options: "civilities" },
      { name: "name", label: "Nom", type: "text", required: true },
      { name: "surnames", label: "Prénom", type: "text" },
      { name: "username", label: "Identifiant", type: "text", required: true },
      { name: "email", label: "E-mail", type: "email", required: true },
      { name: "phone_number", label: "Téléphone fixe", type: "text" },
      { name: "cellphone", label: "Portable", type: "text" },
      { name: "fax", label: "Fax", type: "text" },
      { name: "roles", label: "Rôle", type: "select", required: true, choices: [
        { id: '["ROLE_ADMIN"]', label: "Administrateur" }, { id: '["ROLE_GENERALSERVICE"]', label: "Services généraux" }, { id: '["ROLE_PRINTER"]', label: "Imprimeur" }] },
      { name: "accept_email", label: "Accepte les e-mails", type: "bool" },
      { name: "accept_sms", label: "Accepte les SMS", type: "bool" },
      { name: "is_active", label: "Actif", type: "bool" },
      { name: "comment", label: "Commentaire", type: "textarea" },
    ],
    extra: [
      { key: "civ", label: "Civilité", sql: "(select c.short_label from jc.civility c where c.id = t.civility_id)" },
      { key: "company", label: "Société", sql: `(select string_agg(c.name, ', ') from jc.user_company uc join jc.companies c on c.id = uc.company_id where uc.user_id = t.id)` },
      { key: "role", label: "Rôle", sql: `case when t.roles like '%ROLE_PRINTER%' then 'Imprimeur' when t.roles like '%ROLE_GENERALSERVICE%' then 'Services généraux' else 'Super administrateur' end` },
    ],
    // Contact sans accès à la plateforme : mot de passe inutilisable (les accès sont gérés dans « Comptes d'accès »)
    defaults: { origin: 1, password: "!", is_referent: false, is_can_order: false, is_active: true, accept_email: true, accept_sms: false },
    list: { h1: "Gestion des contacts externes", h2: "Liste des contacts externes", icon: "fa-edit", add: "Ajouter un contact externe", exportLabel: "Export des contacts externes",
      importLabel: "Import - Mise à jour des contacts externes",
      cols: [{ label: "Droits", key: "role" }, { label: "Société", key: "company" }, { label: "Nom", key: "name" }, { label: "Prénom", key: "surnames" }, { label: "Email", key: "email" },
        { label: "Tel", key: "phone_number" }, { label: "Port", key: "cellphone" }, { label: "Fax", key: "fax" }, { label: "Identifiant", key: "username" },
        { label: "Comm Mail", key: "accept_email", kind: "switch" }, { label: "Comm SMS", key: "accept_sms", kind: "switch" }, { label: "Actif", key: "is_active", kind: "switch" }] },
  },
  options: {
    slug: "options", table: "options", title: "Gestion des options", singular: "une option", key: "slug", noTimestamps: true,
    fields: [
      { name: "name", label: "Nom", type: "text", required: true },
      { name: "slug", label: "Code (slug)", type: "text", required: true },
      { name: "option_category_id", label: "Catégorie", type: "select", options: "opt_cats" },
      { name: "price", label: "Prix unitaire HT (€)", type: "text" },
      { name: "has_yes_no", label: "Réponse oui / non", type: "bool" },
      { name: "is_quantity_required", label: "Quantité obligatoire", type: "bool" },
      { name: "is_active", label: "Active", type: "bool" },
      { name: "description", label: "Description", type: "textarea" },
    ],
    extra: [{ key: "cat", label: "Catégorie", sql: "(select c.name from jc.option_category c where c.id = t.option_category_id)" }],
    defaults: { is_active: true, has_yes_no: false, is_quantity_required: false },
    list: { h1: "Gestion des options", h2: "Options des opérations", icon: "fa-pencil", add: "Ajouter une option", band: true,
      cols: [{ label: "Nom", key: "name" }, { label: "Slug", key: "slug" }, { label: "Type d'option", key: "cat" }, { label: "Description", key: "description", kind: "html" },
        { label: "Prix € HT/ex", key: "price", kind: "price" }, { label: "Oui/Non ?", key: "has_yes_no", kind: "bool" }, { label: "Saisie de quantité ?", key: "is_quantity_required", kind: "bool" },
        { label: "Active ?", key: "is_active", kind: "bool" }] },
  },
  "categories-options": {
    slug: "categories-options", table: "option_category", title: "Catégories d'options", singular: "une catégorie", key: "name", noTimestamps: true,
    fields: [{ name: "name", label: "Nom", type: "text", required: true }],
    extra: [{ key: "nb", label: "Options", sql: "(select count(*) from jc.options o where o.option_category_id = t.id)" }],
    defaults: {},
    list: { h1: "Gestion des types d'options", h2: "Types d'options", icon: "fa-pencil", add: "Ajouter un type d'options", band: true, cols: [{ label: "Nom", key: "name" }] },
  },
};

export function getEntity(slug: string) {
  return Object.hasOwn(ENTITIES, slug) ? ENTITIES[slug] : null;
}
const columns = (e: Entity) => e.fields.filter((f) => f.name !== "store_codes").map((f) => f.name);

export type RefRow = Record<string, string | number | boolean | null> & { id: number };

export async function listRows(e: Entity) {
  await requireAdmin();
  const cols = columns(e).map((c) => `t.${c}`).join(", ");
  const extra = e.extra.map((x) => `${x.sql} ${x.key}`).join(", ");
  return q<RefRow>(`select t.id, ${cols}${extra ? `, ${extra}` : ""} from jc.${e.table} t ${e.where ? `where ${e.where}` : ""}
                    order by ${hasActive(e) ? "t.is_active desc, " : ""}t.${keyOf(e)}`);
}

export async function getRow(e: Entity, id: number) {
  const rows = await listRows(e);
  return rows.find((r) => r.id === id) ?? null;
}

export async function getOptions() {
  await requireAdmin();
  const [companies, dp_types, rep_types, civilities, opt_cats] = await Promise.all([
    q<{ id: number; label: string }>(`select id, code || ' – ' || name label from jc.companies order by is_active desc, name`),
    q<{ id: number; label: string }>(`select id, label from jc.delivery_point_type order by id`),
    q<{ id: number; label: string }>(`select id, name label from jc.repiquage_types order by id`),
    q<{ id: number; label: string }>(`select id, short_label label from jc.civility order by id`),
    q<{ id: number; label: string }>(`select id, name label from jc.option_category order by name`),
  ]);
  return { companies, dp_types, rep_types, civilities, opt_cats };
}

/** Lit une valeur saisie (formulaire ou CSV) selon le type du champ. */
function parseValue(f: Field, raw: unknown): string | number | boolean | null {
  const s = raw == null ? "" : String(raw).trim();
  if (f.type === "bool") return ["on", "1", "oui", "true", "vrai", "x"].includes(s.toLowerCase());
  if (f.type === "select" && f.choices) return s || null;
  if (f.type === "select") return s ? Number(s) : null;
  return s || null;
}

/** Contrôle et enregistrement d'une ligne ; renvoie un message d'erreur ou null. */
export async function saveRow(e: Entity, id: number | null, values: Record<string, unknown>): Promise<string | null> {
  await requireAdmin();
  const data: Record<string, string | number | boolean | null> = {};
  for (const f of e.fields) {
    if (f.name === "store_codes") continue;
    const v = parseValue(f, values[f.name]);
    if (f.required && (v === null || v === "")) return `Le champ « ${f.label} » est obligatoire.`;
    if (f.type === "select" && v !== null && (f.choices ? !f.choices.some((c) => c.id === v) : !Number.isInteger(v))) return `Valeur invalide pour « ${f.label} ».`;
    if (f.name === "price" && v !== null && !/^\d+([.,]\d+)?$/.test(String(v))) return "Le prix doit être un nombre (par exemple 0,06).";
    if (f.type === "email" && v && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(v))) return `L'adresse e-mail n'est pas valide.`;
    data[f.name] = v;
  }
  if (typeof data.price === "string") data.price = data.price.replace(",", ".");
  const key = keyOf(e);
  if (key === "code") data.code = String(data.code).toUpperCase();
  const [dup] = await q(`select id from jc.${e.table} where upper(${key}::text) = upper($1) and id <> $2`, [data[key], id ?? 0]);
  if (dup) return `« ${data[key]} » est déjà utilisé.`;

  let storeIds: number[] = [];
  if (e.storeLink) {
    const codes = String(values.store_codes ?? "").split(/[\s,;]+/).map((c) => c.trim().toUpperCase()).filter(Boolean);
    if (codes.length) {
      const found = await q<{ id: number; code: string }>(`select id, upper(code) code from jc.stores where upper(code) = any($1)`, [codes]);
      const missing = codes.filter((c) => !found.some((s) => s.code === c));
      if (missing.length) return `Magasin(s) inconnu(s) : ${missing.join(", ")}`;
      storeIds = found.map((s) => s.id);
    }
  }

  await tx(async (c) => {
    let rowId = id;
    // Les champs non modifiables ici (texte vide autorisé) gardent une valeur par défaut à la création.
    for (const [k, v] of Object.entries(e.defaults)) if (data[k] === null && v !== undefined && k in data) data[k] = v as never;
    if (rowId) {
      const keys = Object.keys(data);
      await c.query(`update jc.${e.table} set ${keys.map((k, i) => `${k} = $${i + 2}`).join(", ")}${e.noTimestamps ? "" : ", updated_at = jc.now_paris()"} where id = $1`, [rowId, ...keys.map((k) => data[k])]);
    } else {
      const all = { ...e.defaults, ...Object.fromEntries(Object.entries(data).filter(([, v]) => v !== null)) };
      const keys = Object.keys(all);
      const r = await c.query(`insert into jc.${e.table} (${keys.join(", ")}${e.noTimestamps ? "" : ", created_at, updated_at"})
         values (${keys.map((_, i) => `$${i + 1}`).join(", ")}${e.noTimestamps ? "" : ", jc.now_paris(), jc.now_paris()"}) returning id`,
        keys.map((k) => all[k]));
      rowId = Number(r.rows[0].id);
    }
    if (e.storeLink && "store_codes" in values) {
      await c.query(`delete from jc.${e.storeLink.table} where ${e.storeLink.col} = $1`, [rowId]);
      if (storeIds.length) await c.query(`insert into jc.${e.storeLink.table} (${e.storeLink.col}, store_id) select $1, unnest($2::bigint[])`, [rowId, storeIds]);
    }
  });
  return null;
}

const headerOf = (f: Field) => (f.type === "select" && !f.choices ? `${f.label} (n°)` : f.label);

/** Lignes d'export CSV : les colonnes portent les libellés du formulaire (réutilisables à l'import). */
export async function exportRows(e: Entity) {
  const rows = await listRows(e);
  return rows.map((r) => Object.fromEntries(e.fields.map((f) => {
    const v = r[f.name];
    return [headerOf(f), f.type === "bool" ? (v ? 1 : 0) : v];
  })));
}

/** Import CSV : met à jour les lignes existantes (même code) et crée les nouvelles. Colonnes = celles de l'export. */
export async function importRows(e: Entity, table: string[][]) {
  const [head, ...data] = table;
  const norm = (s: string) => s.trim().toLowerCase();
  const idx = new Map(e.fields.map((f) => [f.name, head.findIndex((h) => norm(h) === norm(headerOf(f)))]));
  const key = keyOf(e), keyLabel = e.fields.find((f) => f.name === key)!.label;
  if ((idx.get(key) ?? -1) < 0) return { error: `Colonne « ${keyLabel} » introuvable : partez d'un fichier exporté depuis cet écran.` };
  const existing = new Map((await listRows(e)).map((r) => [String(r[key]).toUpperCase(), r]));
  let created = 0, updated = 0;
  const errors: string[] = [];
  for (const [i, cols] of data.entries()) {
    const code = (cols[idx.get(key)!] ?? "").trim().toUpperCase();
    if (!code) continue;
    const old = existing.get(code);
    const values: Record<string, unknown> = old ? { ...old } : {};
    for (const f of e.fields) { const j = idx.get(f.name)!; if (j >= 0) values[f.name] = cols[j]; }
    const err = await saveRow(e, old?.id ?? null, values);
    if (err) errors.push(`Ligne ${i + 2} (${code}) : ${err}`);
    else if (old) updated++; else created++;
  }
  return { created, updated, errors };
}
