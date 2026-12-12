CREATE TABLE "adherent_societes" (
	"adherent_id" integer NOT NULL,
	"societe_id" integer NOT NULL,
	CONSTRAINT "adherent_societes_adherent_id_societe_id_pk" PRIMARY KEY("adherent_id","societe_id")
);
--> statement-breakpoint
CREATE TABLE "adherents" (
	"id" serial PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"civilite" text,
	"nom" text NOT NULL,
	"prenoms" text,
	"email" text,
	"mobile" text,
	"telephone" text,
	"zone" text DEFAULT 'Métropole' NOT NULL,
	"optin_mail" boolean DEFAULT true NOT NULL,
	"optin_sms" boolean DEFAULT true NOT NULL,
	"actif" boolean DEFAULT true NOT NULL,
	CONSTRAINT "adherents_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "campagnes" (
	"id" serial PRIMARY KEY NOT NULL,
	"nom" text NOT NULL,
	"slug" text NOT NULL,
	"date_debut" date NOT NULL,
	"date_fin" date NOT NULL,
	"cloture_commande" date,
	"cloture_livraison" date,
	"cloture_facturation" date,
	"cloture_devis" date,
	CONSTRAINT "campagnes_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "commandes" (
	"id" serial PRIMARY KEY NOT NULL,
	"operation_id" integer NOT NULL,
	"adherent_id" integer NOT NULL,
	"magasin_id" integer NOT NULL,
	"version" text DEFAULT 'METROPOLE' NOT NULL,
	"qte_magasin" integer DEFAULT 0 NOT NULL,
	"qte_zone_primaire" integer DEFAULT 0 NOT NULL,
	"qte_zone_totale" integer DEFAULT 0 NOT NULL,
	"statut" text DEFAULT 'Non commencé' NOT NULL,
	"livraison_ok" boolean DEFAULT false NOT NULL,
	"facturation_ok" boolean DEFAULT false NOT NULL,
	"devis_ok" boolean DEFAULT false NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "magasins" (
	"id" serial PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"siret" text,
	"denomination" text NOT NULL,
	"adresse" text,
	"code_postal" text,
	"ville" text,
	"telephone" text,
	"fax" text,
	"societe_id" integer,
	CONSTRAINT "magasins_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "operations" (
	"id" serial PRIMARY KEY NOT NULL,
	"campagne_id" integer,
	"slug" text NOT NULL,
	"nom" text NOT NULL,
	"description" text,
	"pack" boolean DEFAULT false NOT NULL,
	"couverture" text,
	"date_debut_validite" date,
	"date_limite_commande" date,
	"date_limite_livraison" date,
	"date_fin_validite" date,
	"quantite_n1" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "operations_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "societes" (
	"id" serial PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"nom" text NOT NULL,
	"siret" text,
	"adresse" text,
	"code_postal" text,
	"ville" text,
	CONSTRAINT "societes_code_unique" UNIQUE("code")
);
--> statement-breakpoint
ALTER TABLE "adherent_societes" ADD CONSTRAINT "adherent_societes_adherent_id_adherents_id_fk" FOREIGN KEY ("adherent_id") REFERENCES "public"."adherents"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "adherent_societes" ADD CONSTRAINT "adherent_societes_societe_id_societes_id_fk" FOREIGN KEY ("societe_id") REFERENCES "public"."societes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "commandes" ADD CONSTRAINT "commandes_operation_id_operations_id_fk" FOREIGN KEY ("operation_id") REFERENCES "public"."operations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "commandes" ADD CONSTRAINT "commandes_adherent_id_adherents_id_fk" FOREIGN KEY ("adherent_id") REFERENCES "public"."adherents"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "commandes" ADD CONSTRAINT "commandes_magasin_id_magasins_id_fk" FOREIGN KEY ("magasin_id") REFERENCES "public"."magasins"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "magasins" ADD CONSTRAINT "magasins_societe_id_societes_id_fk" FOREIGN KEY ("societe_id") REFERENCES "public"."societes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "operations" ADD CONSTRAINT "operations_campagne_id_campagnes_id_fk" FOREIGN KEY ("campagne_id") REFERENCES "public"."campagnes"("id") ON DELETE set null ON UPDATE no action;