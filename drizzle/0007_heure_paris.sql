-- Les tables d'origine (schéma jc) stockent l'heure de Paris, sans fuseau.
CREATE OR REPLACE FUNCTION jc.now_paris() RETURNS timestamp LANGUAGE sql STABLE AS $$ SELECT (now() AT TIME ZONE 'Europe/Paris')::timestamp $$;
--> statement-breakpoint
-- Envois journalisés par la nouvelle appli en heure UTC : passage à l'heure de Paris.
UPDATE jc.sender_log SET date_send = (date_send AT TIME ZONE 'UTC') AT TIME ZONE 'Europe/Paris',
  created_at = (created_at AT TIME ZONE 'UTC') AT TIME ZONE 'Europe/Paris',
  updated_at = (updated_at AT TIME ZONE 'UTC') AT TIME ZONE 'Europe/Paris'
WHERE id > 32263;
--> statement-breakpoint
UPDATE jc.order_pack SET contact_required_at = (contact_required_at AT TIME ZONE 'UTC') AT TIME ZONE 'Europe/Paris'
WHERE contact_required_at >= '2026-12-01';
