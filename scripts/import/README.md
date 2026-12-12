# Import de l'historique (MariaDB → Postgres)

Les données ne sont **jamais** versionnées : seuls les scripts le sont.

1. Charger le dump d'origine dans une base MariaDB de travail `anon`.
2. `python3 anonymize.py anon` — remplace noms, emails, téléphones, mots de passe, jetons, liens magiques.
   Les noms de magasins et de sociétés sont conservés.
3. `python3 verify_anon.py <base_origine> anon` — cherche toute donnée personnelle d'origine restante.
4. `pgloader pgloader.load` — copie `anon` vers Postgres en conservant le modèle d'origine.
5. `python3 fix_fks.py anon <url_postgres>` — recrée les clés étrangères de type différent.
