CREATE TABLE "login_attempts" (
	"id" serial PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"ip" text,
	"success" boolean NOT NULL,
	"at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"password_hash" text NOT NULL,
	"civilite" text,
	"nom" text NOT NULL,
	"prenom" text,
	"role" text DEFAULT 'adherent' NOT NULL,
	"adherent_id" integer,
	"actif" boolean DEFAULT true NOT NULL,
	"doit_changer_mdp" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"last_login_at" timestamp,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_adherent_id_adherents_id_fk" FOREIGN KEY ("adherent_id") REFERENCES "public"."adherents"("id") ON DELETE set null ON UPDATE no action;