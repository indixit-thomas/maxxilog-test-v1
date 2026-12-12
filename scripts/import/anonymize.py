"""
Anonymise une copie de la base MariaDB Maxxilog (à lancer sur une base de travail, jamais sur la production).

- Personnes (table user) : nom, prénoms, identifiant, emails, téléphones, fax, commentaire, suppléants
  remplacés par des valeurs fictives déterministes (le même user garde le même pseudonyme partout).
- Mots de passe, jetons, liens magiques, demandes de réinitialisation : supprimés.
- Magasins / points de livraison : emails, téléphones, fax, noms de contact remplacés.
- Textes libres (emails envoyés, historique d'audit, commentaires) : les noms connus, emails
  et numéros de téléphone qu'ils contiennent sont remplacés ; les IP sont effacées.

Usage : python3 anonymize.py <nom_de_la_base>
"""
import hashlib, json, re, sys
import pymysql

DB = sys.argv[1] if len(sys.argv) > 1 else "src"
cx = pymysql.connect(unix_socket="/run/mysqld/mysqld.sock", user="root", database=DB, charset="utf8mb4", autocommit=False)
cur = cx.cursor()

NOMS = ["MARTIN", "BERNARD", "DUBOIS", "THOMAS", "ROBERT", "RICHARD", "PETIT", "DURAND", "LEROY", "MOREAU", "SIMON", "LAURENT",
        "LEFEBVRE", "MICHEL", "GARCIA", "DAVID", "BERTRAND", "ROUX", "VINCENT", "FOURNIER", "MOREL", "GIRARD", "ANDRE", "MERCIER",
        "DUPONT", "LAMBERT", "BONNET", "FRANCOIS", "MARTINEZ", "LEGRAND", "GARNIER", "FAURE", "ROUSSEL", "BLANC", "GUERIN", "MULLER",
        "HENRY", "PERRIN", "MORIN", "MATHIEU", "CLEMENT", "GAUTHIER", "DUMONT", "LOPEZ", "FONTAINE", "CHEVALIER", "ROBIN", "MASSON"]
PRENOMS = ["JEAN", "MARIE", "PIERRE", "SOPHIE", "LUC", "ANNE", "PAUL", "CLAIRE", "MARC", "JULIE", "NICOLAS", "CAMILLE", "LOUIS",
           "EMMA", "HUGO", "LEA", "THEO", "CHLOE", "ARTHUR", "MANON", "GABRIEL", "INES", "JULES", "SARAH"]

def h(*parts):
    return int(hashlib.sha256("|".join(map(str, parts)).encode()).hexdigest(), 16)

def fake_phone(kind, key, mobile=False):
    n = h(kind, key)
    pre = "06" if mobile else "0" + str(1 + n % 5)
    d = f"{n % 10**8:08d}"
    return f"{pre} {d[0:2]} {d[2:4]} {d[4:6]} {d[6:8]}"

# ---------------------------------------------------------------- personnes
cur.execute("select id, name, surnames, username, email, preferred_email, search_name, roles from user")
users = cur.fetchall()

# Points de livraison au nom d'une personne (dépôts chez un particulier) : nom, société et adresse remplacés.
real_names = {u[1].strip().upper() for u in users if u[1] and len(u[1].strip()) >= 4}
cur.execute("select id, name, pdl_company from delivery_points")
for did, dname, dcomp in cur.fetchall():
    txt = f"{dname or ''} {dcomp or ''}".upper()
    if "JOUECLUB" in txt:
        continue
    words = set(re.findall(r"[A-ZÀ-Ÿ'-]+", txt))
    if re.match(r"^(MR|MME|M\.|MADAME|MONSIEUR|CHEZ)\b", (dname or "").upper().strip()) or (words & real_names - {"SIEGE", "ROUTAGE", "DEPOT"}):
        cur.execute("update delivery_points set name=%s, pdl_company=%s, address=%s where id=%s",
                    (f"DEPOT PARTICULIER {did}", f"DEPOT {did}", f"{1 + h('a', did) % 99} RUE DE L'EXEMPLE", did))
name_map = {}   # ancien texte -> nouveau (pour les textes libres)
email_map = {}
for uid, name, surnames, username, email, pref_email, search_name, roles in users:
    nom = f"{NOMS[h('n', uid) % len(NOMS)]}"
    prenom = PRENOMS[h('p', uid) % len(PRENOMS)]
    role = "admin" if roles and "ADMIN" in roles else "adherent"
    new_email = f"{role}{uid}@exemple.test"
    new_username = f"{role}{uid}"
    for old, new in ((name, nom), (surnames, prenom), (search_name, f"{nom} {prenom}")):
        if old and len(old.strip()) >= 3:
            name_map[old.strip()] = new
    if name and surnames:
        name_map[f"{name.strip()} {surnames.strip()}"] = f"{nom} {prenom}"
        name_map[f"{surnames.strip()} {name.strip()}"] = f"{prenom} {nom}"
    for old in (email, pref_email, username):
        if old and "@" in old:
            email_map[old.strip().lower()] = new_email
    if username and "@" not in username and len(username) >= 3:
        name_map[username.strip()] = new_username
    cur.execute("""update user set name=%s, surnames=%s, username=%s, email=%s, preferred_email=%s, search_name=%s,
        phone_number=%s, cellphone=%s, fax=NULL, preferred_sms=%s, comment=NULL, substitute=NULL,
        password='!anonymise', remember_token=NULL, email_verified_at=email_verified_at where id=%s""",
        (nom, prenom, new_username, new_email, new_email, f"{nom} {prenom}",
         fake_phone("t", uid), fake_phone("m", uid, True), fake_phone("m", uid, True), uid))

for t in ("password_resets", "magic_link"):
    cur.execute(f"delete from {t}")

# ---------------------------------------------------------------- magasins, points de livraison
cur.execute("select id from stores")
for (sid,) in cur.fetchall():
    cur.execute("update stores set email=if(email is null or email='', email, %s), phone_number=if(phone_number is null or phone_number='', phone_number, %s), fax=NULL, comment=NULL where id=%s",
                (f"magasin{sid}@exemple.test", fake_phone("s", sid), sid))
cur.execute("select id, contact_name from delivery_points")
for did, contact in cur.fetchall():
    if contact and len(contact.strip()) >= 3:
        name_map[contact.strip()] = f"CONTACT {did}"
    cur.execute("update delivery_points set contact_name=if(contact_name is null or contact_name='', contact_name, %s), phone_number=if(phone_number is null or phone_number='', phone_number, %s) where id=%s",
                (f"CONTACT {did}", fake_phone("d", did), did))

# ---------------------------------------------------------------- textes libres
EMAIL_RE = re.compile(r"[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}")
PHONE_RE = re.compile(r"(?<!\d)(?:\+33\s?|0)[1-9](?:[\s.\-]?\d{2}){4}(?!\d)")
# Mots génériques (comptes de service, marque, vocabulaire métier) à ne jamais remplacer dans les textes
STOP = {"maxxilog", "joueclub", "jouéclub", "commande", "commandes", "jce", "admin", "support", "test", "magasin", "livraison",
        "facturation", "catalogue", "imprimeur", "mediapost", "centrale"}
cur.execute("select name from stores union select name from companies")
STOP |= {r[0].strip().lower() for r in cur.fetchall() if r[0]}
for k in [k for k in name_map if k.lower() in STOP]:
    del name_map[k]
names_sorted = sorted(name_map, key=len, reverse=True)
NAME_RE = re.compile(r"(?<![\w])(" + "|".join(re.escape(n) for n in names_sorted) + r")(?![\w])", re.IGNORECASE) if names_sorted else None
lower_map = {k.lower(): v for k, v in name_map.items()}
KEEP_EMAILS = {"support@maxxilog.fr"}

def scrub_json(obj):
    if isinstance(obj, str):
        return scrub(obj, json_ok=False)
    if isinstance(obj, list):
        return [scrub_json(x) for x in obj]
    if isinstance(obj, dict):
        return {k: scrub_json(v) for k, v in obj.items()}
    return obj

MAGIC_RE = re.compile(r"(/magiclink/)[A-Za-z0-9]+")

def scrub(text, json_ok=True):
    if not text:
        return text
    text = MAGIC_RE.sub(r"\1lien-desactive", text)  # liens de connexion directe vers l'appli actuelle
    if json_ok and text[:1] in "[{":
        try:
            return json.dumps(scrub_json(json.loads(text)), ensure_ascii=False)
        except ValueError:
            pass
    text = EMAIL_RE.sub(lambda m: m.group(0) if m.group(0).lower() in KEEP_EMAILS else email_map.get(m.group(0).lower(), "anonyme@exemple.test"), text)
    text = PHONE_RE.sub(lambda m: fake_phone("x", m.group(0)), text)
    if NAME_RE:
        text = NAME_RE.sub(lambda m: lower_map.get(m.group(0).lower(), m.group(0)), text)
    return text

FREE_TEXT = {
    "sender_log": ["content", "sended_to", "subject"],
    "alert_stack": ["text_specific", "modified_data"],
    "order_deliveries": ["comment"],
    "order_repiquages": ["comment"],
    "delivery_points": ["comment"],
    "companies": ["comment"],
    "news": ["content"],
}
cur.execute("select table_name from information_schema.tables where table_schema=%s and table_name like '%%\\_audit'", (DB,))
for (t,) in cur.fetchall():
    FREE_TEXT[t] = ["diffs", "blame_user"]
    cur.execute(f"update `{t}` set ip=NULL, blame_user_fqdn=NULL")

for table, cols in FREE_TEXT.items():
    pk = "id"
    cur.execute(f"select {pk}, {', '.join('`'+c+'`' for c in cols)} from `{table}`")
    rows = cur.fetchall()
    changed = 0
    for row in rows:
        new = [scrub(v) if isinstance(v, str) else v for v in row[1:]]
        if new != list(row[1:]):
            cur.execute(f"update `{table}` set {', '.join('`'+c+'`=%s' for c in cols)} where {pk}=%s", (*new, row[0]))
            changed += 1
    print(f"{table}: {changed}/{len(rows)} lignes nettoyées", flush=True)
    cx.commit()

cx.commit()

# ---------------------------------------------------------------- contrôle
cur.execute("select email from user")
assert all(e is None or e.endswith("@exemple.test") for (e,) in cur.fetchall())
print(f"OK — {len(users)} personnes anonymisées, {len(name_map)} noms et {len(email_map)} emails remplacés dans les textes libres")
