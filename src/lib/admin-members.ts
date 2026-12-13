import "server-only";
import { requireAdmin } from "./auth";
import { q } from "./jc";

export type AdminMember = {
  id: number; code: string; name: string; surnames: string; email: string | null; accept_email: boolean; accept_sms: boolean;
  is_active: boolean; zone: string | null; catalog_version_id: number | null; substitute: string | null;
  mags: { name: string; zip: string | null }[];
};

export async function listAdminMembers(includeInactive: boolean) {
  await requireAdmin();
  return q<AdminMember>(
    `select u.id, u.adherent_code code, u.name, u.surnames, u.email, coalesce(u.accept_email, false) accept_email,
            coalesce(u.accept_sms, false) accept_sms, u.is_active, cv.name zone, u.catalog_version_id, u.substitute,
            coalesce((select json_agg(json_build_object('name', s.name, 'zip', s.zip_code) order by s.code)
               from jc.stores s join jc.user_company uc on uc.company_id = s.company_id where uc.user_id = u.id and s.is_active), '[]') mags
       from jc."user" u left join jc.catalog_version cv on cv.id = u.catalog_version_id
      where u.roles like '%ROLE_MEMBER%' and ($1 or u.is_active) order by u.adherent_code`, [includeInactive]);
}

export async function listMemberCompaniesStores() {
  await requireAdmin();
  return q<{ code: string; name: string; surnames: string; ccode: string | null; cname: string; scode: string | null; sname: string | null }>(
    `select u.adherent_code code, u.name, u.surnames, c.code ccode, c.name cname, s.code scode, s.name sname
       from jc."user" u join jc.user_company uc on uc.user_id = u.id join jc.companies c on c.id = uc.company_id
       left join jc.stores s on s.company_id = c.id and s.is_active
      where u.roles like '%ROLE_MEMBER%' and u.is_active order by u.adherent_code, c.name, s.code`);
}

export async function getAdminMember(id: number) {
  await requireAdmin();
  const [m] = await q<AdminMember>(
    `select u.id, u.adherent_code code, u.name, u.surnames, u.email, coalesce(u.accept_email, false) accept_email,
            coalesce(u.accept_sms, false) accept_sms, u.is_active, null zone, u.catalog_version_id, u.substitute, '[]'::json mags
       from jc."user" u where u.id = $1 and u.roles like '%ROLE_MEMBER%'`, [id]);
  return m ?? null;
}

export async function listCatalogVersions() {
  return q<{ id: number; name: string }>(`select id, name from jc.catalog_version where is_active order by id`);
}

/** Compte de connexion relié à un adhérent (s'il existe). */
export async function getMemberAccess(jcUserId: number) {
  await requireAdmin();
  const { db, schema } = await import("@/db");
  const { eq } = await import("drizzle-orm");
  const [u] = await db.select({ email: schema.users.email, actif: schema.users.actif, lastLoginAt: schema.users.lastLoginAt, doitChangerMdp: schema.users.doitChangerMdp, invitedAt: schema.users.invitedAt })
    .from(schema.users).where(eq(schema.users.jcUserId, jcUserId));
  return u ?? null;
}
