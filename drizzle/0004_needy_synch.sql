DROP TABLE IF EXISTS "public"."adherent_societes" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "public"."adherents" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "public"."campagnes" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "public"."commandes" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "public"."magasins" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "public"."operations" CASCADE;--> statement-breakpoint
DROP TABLE IF EXISTS "public"."societes" CASCADE;--> statement-breakpoint
ALTER TABLE "public"."users" DROP CONSTRAINT IF EXISTS "users_adherent_id_adherents_id_fk";
--> statement-breakpoint
ALTER TABLE "public"."users" DROP COLUMN IF EXISTS "adherent_id";