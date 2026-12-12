import { pgTable, serial, text, integer, boolean, date, timestamp, primaryKey } from "drizzle-orm/pg-core";

export const societes = pgTable("societes", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  nom: text("nom").notNull(),
  siret: text("siret"),
  adresse: text("adresse"),
  codePostal: text("code_postal"),
  ville: text("ville"),
});

export const magasins = pgTable("magasins", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  siret: text("siret"),
  denomination: text("denomination").notNull(),
  adresse: text("adresse"),
  codePostal: text("code_postal"),
  ville: text("ville"),
  telephone: text("telephone"),
  fax: text("fax"),
  societeId: integer("societe_id").references(() => societes.id),
});

export const adherents = pgTable("adherents", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(), // adh_10135
  civilite: text("civilite"),
  nom: text("nom").notNull(),
  prenoms: text("prenoms"),
  email: text("email"),
  mobile: text("mobile"),
  telephone: text("telephone"),
  zone: text("zone").notNull().default("Métropole"),
  optinMail: boolean("optin_mail").notNull().default(true),
  optinSms: boolean("optin_sms").notNull().default(true),
  actif: boolean("actif").notNull().default(true),
});

export const adherentSocietes = pgTable(
  "adherent_societes",
  {
    adherentId: integer("adherent_id").notNull().references(() => adherents.id, { onDelete: "cascade" }),
    societeId: integer("societe_id").notNull().references(() => societes.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.adherentId, t.societeId] })],
);

export const campagnes = pgTable("campagnes", {
  id: serial("id").primaryKey(),
  nom: text("nom").notNull(),
  slug: text("slug").notNull().unique(),
  dateDebut: date("date_debut").notNull(),
  dateFin: date("date_fin").notNull(),
  // clôtures des étapes
  clotureCommande: date("cloture_commande"),
  clotureLivraison: date("cloture_livraison"),
  clotureFacturation: date("cloture_facturation"),
  clotureDevis: date("cloture_devis"),
});

export const operations = pgTable("operations", {
  id: serial("id").primaryKey(),
  campagneId: integer("campagne_id").references(() => campagnes.id, { onDelete: "set null" }),
  slug: text("slug").notNull().unique(),
  nom: text("nom").notNull(),
  description: text("description"),
  pack: boolean("pack").notNull().default(false),
  couverture: text("couverture"),
  dateDebutValidite: date("date_debut_validite"),
  dateLimiteCommande: date("date_limite_commande"),
  dateLimiteLivraison: date("date_limite_livraison"),
  dateFinValidite: date("date_fin_validite"),
  quantiteN1: integer("quantite_n1").notNull().default(0),
});

export const STATUTS_COMMANDE = ["Non commencé", "En cours", "Ordres passés", "Refus"] as const;

export const commandes = pgTable("commandes", {
  id: serial("id").primaryKey(),
  operationId: integer("operation_id").notNull().references(() => operations.id, { onDelete: "cascade" }),
  adherentId: integer("adherent_id").notNull().references(() => adherents.id, { onDelete: "cascade" }),
  magasinId: integer("magasin_id").notNull().references(() => magasins.id, { onDelete: "cascade" }),
  version: text("version").notNull().default("METROPOLE"),
  qteMagasin: integer("qte_magasin").notNull().default(0),
  qteZonePrimaire: integer("qte_zone_primaire").notNull().default(0),
  qteZoneTotale: integer("qte_zone_totale").notNull().default(0),
  statut: text("statut").notNull().default("Non commencé"),
  livraisonOk: boolean("livraison_ok").notNull().default(false),
  facturationOk: boolean("facturation_ok").notNull().default(false),
  devisOk: boolean("devis_ok").notNull().default(false),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// ---------------------------------------------------------------- comptes d'accès
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  civilite: text("civilite"),
  nom: text("nom").notNull(),
  prenom: text("prenom"),
  role: text("role").notNull().default("adherent"), // admin | adherent
  adherentId: integer("adherent_id").references(() => adherents.id, { onDelete: "set null" }),
  // Adhérent du modèle d'origine (schéma jc) auquel ce compte donne accès
  jcUserId: integer("jc_user_id"),
  actif: boolean("actif").notNull().default(true),
  doitChangerMdp: boolean("doit_changer_mdp").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  lastLoginAt: timestamp("last_login_at"),
});

export const loginAttempts = pgTable("login_attempts", {
  id: serial("id").primaryKey(),
  email: text("email").notNull(),
  ip: text("ip"),
  success: boolean("success").notNull(),
  at: timestamp("at").notNull().defaultNow(),
});

// ---------------------------------------------------------------- messagerie
// Liens envoyés par e-mail : connexion directe (adhérent) et réinitialisation du mot de passe.
// On ne stocke que l'empreinte SHA-256 du jeton.
export const loginTokens = pgTable("login_tokens", {
  id: serial("id").primaryKey(),
  tokenHash: text("token_hash").notNull().unique(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  purpose: text("purpose").notNull(), // login | reset
  expiresAt: timestamp("expires_at").notNull(),
  usedAt: timestamp("used_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Réglage des relances automatiques par campagne (jc.pack)
export const reminderSettings = pgTable("reminder_settings", {
  packId: integer("pack_id").primaryKey(),
  enabled: boolean("enabled").notNull().default(true),
  days: text("days").notNull().default("10,5,1"),
  sms: boolean("sms").notNull().default(true),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Envois déjà faits, pour ne jamais envoyer deux fois la même relance
export const messageDedup = pgTable("message_dedup", {
  key: text("key").primaryKey(),
  at: timestamp("at").notNull().defaultNow(),
});
