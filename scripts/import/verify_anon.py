"""Vérifie qu'aucune donnée personnelle d'origine (base src) ne subsiste dans la base anonymisée (base anon)."""
import re, sys, collections, pymysql
SRC, DST = sys.argv[1], sys.argv[2]
def conn(db): return pymysql.connect(unix_socket="/run/mysqld/mysqld.sock", user="root", database=db, charset="utf8mb4")
s = conn(SRC).cursor()
digits = lambda x: re.sub(r"\D", "", x or "")
emails, phones, names = set(), set(), set()
s.execute("select name, surnames, username, email, preferred_email, phone_number, cellphone, fax, preferred_sms, search_name, substitute from user")
for name, sur, user, em, pem, ph, cell, fax, psms, search, subst in s.fetchall():
    for e in (em, pem, user) + tuple(re.findall(r"[\w.+-]+@[\w.-]+", subst or "")):
        if e and "@" in e: emails.add(e.lower().strip())
    for p in (ph, cell, fax, psms):
        if len(digits(p)) >= 9: phones.add(digits(p)[-9:])
    for n in (name, sur):
        if n and len(n.strip()) >= 4: names.add(n.strip().lower())
s.execute("select contact_name, phone_number from delivery_points")
for c, p in s.fetchall():
    if c and len(c.strip()) >= 4: names.add(c.strip().lower())
    if len(digits(p)) >= 9: phones.add(digits(p)[-9:])
s.execute("select email, phone_number, fax from stores")
for e, p, f in s.fetchall():
    if e and "@" in e: emails.add(e.lower().strip())
    for x in (p, f):
        if len(digits(x)) >= 9: phones.add(digits(x)[-9:])
STOP = {"maxxilog", "joueclub", "commande", "admin", "support", "test", "demo"}
s.execute("select name from stores union select name from companies")
STOP |= {r[0].strip().lower() for r in s.fetchall() if r[0]}
names -= STOP
import ast
src = open(__file__.replace("verify_anon.py", "anonymize.py")).read()
FAKE = set()
for var in ("NOMS", "PRENOMS"):
    m = re.search(var + r" = (\[.*?\])", src, re.S); FAKE |= {x.lower() for x in ast.literal_eval(m.group(1))}
names -= FAKE
emails -= {"support@maxxilog.fr"}

d = conn(DST).cursor()
d.execute("select table_name, column_name from information_schema.columns where table_schema=%s and data_type in ('varchar','text','longtext','mediumtext','char')", (DST,))
cols = d.fetchall()
name_re = re.compile(r"(?<!\w)(" + "|".join(re.escape(n) for n in sorted(names, key=len, reverse=True)) + r")(?!\w)", re.I)
phone_re = re.compile(r"(?:\+33\s?|0)[1-9](?:[\s.\-]?\d{2}){4}")
found = collections.Counter(); examples = {}
for t, c in cols:
    if t in ("stores", "companies") and c in ("name", "address", "city", "town", "code"):
        continue  # noms et adresses d'entreprises conservés volontairement
    d.execute(f"select `{c}` from `{t}` where `{c}` is not null and `{c}` <> ''")
    for (v,) in d.fetchall():
        lv = v.lower()
        for e in re.findall(r"[\w.+-]+@[\w.-]+\.\w+", lv):
            if e in emails: found[(t, c, "email")] += 1
        for p in phone_re.findall(v):
            if digits(p)[-9:] in phones: found[(t, c, "tel")] += 1
        m = name_re.search(v)
        if m: found[(t, c, "nom")] += 1; examples.setdefault((t, c, "nom"), m.group(0))
print(f"Référence : {len(names)} noms, {len(emails)} emails, {len(phones)} téléphones d'origine")
if not found: print("AUCUNE donnée personnelle d'origine retrouvée.")
for k, v in sorted(found.items(), key=lambda x: -x[1]): print(k, v, "ex:", examples.get(k, ""))
