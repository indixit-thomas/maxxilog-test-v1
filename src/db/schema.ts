import { pgTable, serial, text, integer, boolean, timestamp, customType, primaryKey } from "drizzle-orm/pg-core";

const bytea = customType<{ data: Buffer }>({ dataType: () => "bytea" });

// ---------------------------------------------------------------- comptes d'accès
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  civilite: text("civilite"),
  nom: text("nom").notNull(),
  prenom: text("prenom"),
  role: text("role").notNull().default("adherent"), // admin | adherent
  // Adhérent du modèle d'origine (schéma jc) auquel ce compte donne accès
  jcUserId: integer("jc_user_id"),
  actif: boolean("actif").notNull().default(true),
  doitChangerMdp: boolean("doit_changer_mdp").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  lastLoginAt: timestamp("last_login_at"),
  // dernier e-mail de premier accès envoyé
  invitedAt: timestamp("invited_at"),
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
  purpose: text("purpose").notNull(), // login | reset | welcome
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

// ---------------------------------------------------------------- visuels de couverture des opérations
// Le nom est celui enregistré dans jc.operations.image (noms d'origine conservés pour l'historique).
export const visuals = pgTable("visuals", {
  name: text("name").primaryKey(),
  mime: text("mime").notNull(),
  data: bytea("data").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Documents volumineux (guide utilisateur PDF), stockés par morceaux de 3 Mo pour rester sous la taille maximale des requêtes.
export const documentChunks = pgTable("document_chunks", {
  name: text("name").notNull(),
  idx: integer("idx").notNull(),
  data: bytea("data").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [primaryKey({ columns: [t.name, t.idx] })]);
