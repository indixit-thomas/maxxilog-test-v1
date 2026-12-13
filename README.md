# Maxxilog JouéClub — version de test

Refonte de la plateforme de commande des opérations catalogues.
Stack : **Next.js 16** (App Router) · **Postgres (Neon)** · **Brevo** (e-mails et SMS) · déploiement **Vercel**.

## Données

- Schéma `jc` : le modèle de l'application d'origine, avec l'historique anonymisé (requêtes SQL via `src/lib/jc.ts`).
- Schéma `public` (Drizzle, `src/db/schema.ts`) : comptes d'accès, tentatives de connexion, liens de connexion, réglages des relances.

## Démarrer en local

```bash
npm install
cp .env.example .env.local   # renseigner DATABASE_URL et SESSION_SECRET
npm run db:migrate
npm run dev
```

## Variables d'environnement (Vercel)

| Variable | Rôle |
|---|---|
| `DATABASE_URL` | Neon (ajoutée par l'intégration) |
| `SESSION_SECRET` | chiffrement des sessions |
| `ADMIN_EMAIL` | premier administrateur |
| `CRON_SECRET` | protège `/api/relances` (relances à 10 h et 17 h) |
| `BREVO_API_KEY` | envoi des e-mails et SMS |
| `MAIL_FROM`, `SMS_SENDER` | expéditeurs |
| `MESSAGES_MODE` | `simulation` (défaut), `test` ou `reel` |
| `MESSAGES_TEST_EMAIL`, `MESSAGES_TEST_PHONE` | destinataires du mode `test` |
| `OPTIONS_EMAIL_TO`, `OPTIONS_EMAIL_CC` | Service Carte Magique : avis de l'étape 5 (adresses séparées par des virgules) |

**Relances** (`src/lib/relances.ts`, comme l'outil d'origine) : à chaque passage (10 h et 17 h), les relances J-15/J-10/J-5 sont préparées deux jours avant dans `jc.alert_stack`, non autorisées ; un administrateur les autorise dans Communication → Gestion des relances ; les relances autorisées du jour partent (e-mail si l'adhérent l'accepte, suppléants en copie, sinon SMS).

## Structure

- `src/app/(app)/` — espace administrateur
- `src/app/espace/` — espace adhérent
- `src/lib/` — accès aux données, règles de commande, messages
- `scripts/import/` — anonymisation et chargement de l'historique (aucune donnée n'est versionnée)
