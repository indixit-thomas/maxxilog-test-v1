"""Après pgloader : recrée les clés étrangères refusées pour cause de type différent (int vs bigint)."""
import sys, pymysql, psycopg2
MYSQL_DB, PG_URL = sys.argv[1], sys.argv[2]
m = pymysql.connect(unix_socket="/run/mysqld/mysqld.sock", user="root", database=MYSQL_DB).cursor()
m.execute("""select k.constraint_name, k.table_name, k.column_name, k.referenced_table_name, k.referenced_column_name, r.delete_rule
 from information_schema.key_column_usage k join information_schema.referential_constraints r
   on r.constraint_name = k.constraint_name and r.constraint_schema = k.constraint_schema
 where k.table_schema = %s and k.referenced_table_name is not null""", (MYSQL_DB,))
fks = [f for f in m.fetchall() if f[1] not in ("magic_link", "password_resets", "migration_versions")]
pg = psycopg2.connect(PG_URL); c = pg.cursor()
c.execute("select conname from pg_constraint where contype = 'f'"); existing = {r[0] for r in c.fetchall()}
def typ(t, col):
    c.execute("select data_type from information_schema.columns where table_schema='public' and table_name=%s and column_name=%s", (t, col))
    return c.fetchone()[0]
for name, t, col, rt, rcol, rule in fks:
    name, t, col, rt, rcol = (x.lower() for x in (name, t, col, rt, rcol))
    if name in existing: continue
    if typ(t, col) != typ(rt, rcol): c.execute(f'alter table "{t}" alter column "{col}" type {typ(rt, rcol)}')
    act = {"CASCADE": "on delete cascade", "SET NULL": "on delete set null"}.get(rule, "")
    c.execute(f'alter table "{t}" add constraint "{name}" foreign key ("{col}") references "{rt}" ("{rcol}") {act}')
pg.commit(); print("OK")
