# Maxxilog JouéClub — version de test

Refonte de la plateforme de commande des opérations catalogues.
Stack : **Next.js 16** (App Router) · **Drizzle ORM** · **Postgres (Neon)** · déploiement **Vercel**.

## Démarrer en local

```bash
npm install
cp .env.example .env.local   # renseigner DATABASE_URL
npm run db:migrate           # crée les tables
npm run db:seed              # données de test fictives
npm run dev
```

## Déployer (GitHub + Vercel + Neon)

1. Pousser ce dépôt sur GitHub.
2. Sur Vercel : *Add New Project* → importer le dépôt.
3. Onglet *Storage* du projet → *Neon* (Marketplace) : `DATABASE_URL` est ajoutée automatiquement.
4. Ajouter la variable `APP_PASSWORD` (mot de passe de la version de test, authentification HTTP).
5. Lancer une fois `npm run db:migrate` et `npm run db:seed` avec la `DATABASE_URL` de Neon (`vercel env pull .env.local`).

## Écrans

| Écran | État |
|---|---|
| Accueil, Tableau de bord | ✅ |
| Catalogue : campagnes, opérations | ✅ |
| Étape 1 : commandes et relances (filtre, actions groupées, export CSV) | ✅ |
| Référentiel : magasins, sociétés | ✅ |
| Utilisateurs : adhérents | ✅ |
| Étapes 2, 3, 4, 6 · import campagne · points de livraison · repiquages · contacts externes · communication · devis transport | à venir |

## Structure

- `src/db/schema.ts` — schéma (sociétés, magasins, adhérents, campagnes, opérations, commandes)
- `src/lib/data.ts` — requêtes
- `src/app/(app)/` — pages
- `src/components/DataTable.tsx` — tableau (recherche, tri, pagination) commun à tous les écrans
- `scripts/seed.ts` — données fictives
