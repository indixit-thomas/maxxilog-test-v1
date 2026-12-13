import "server-only";
import { requireAdmin } from "./auth";
import { q } from "./jc";

export type AdminMember = {
  id: number; code: string; username: string; name: string; surnames: string; email: string | null; accept_email: boolean; accept_sms: boolean;
  is_active: boolean; is_can_order: boolean; zone: string | null; country_id: number | null; version: string | null; substitute: string | null;
  phone: string | null; fax: string | null; cellphone: string | null;
  mags: { name: string; zip: string | null }[];
};

/** Département d'un code postal, comme getDepartmentFromZipCode de l'original (3 chiffres pour l'outre-mer). */
export const department = (zip: string | null) =>
  zip && /^\d+$/.test(zip) ? zip.slice(0, zip.startsWith("97") || zip.startsWith("98") ? 3 : 2) : "";

const MEMBER_COLS = `u.id, u.adherent_code code, u.username, u.name, u.surnames, u.email, coalesce(u.accept_email, false) accept_email,
  coalesce(u.accept_sms, false) accept_sms, u.is_active, coalesce(u.is_can_order, false) is_can_order, co.label zone, u.country_id,
  cv.name version, u.substitute, u.phone_number phone, u.fax, u.cellphone`;

/** Adhérents (users/members.html.twig) ; sans filtre, tous comme l'original, sinon les actifs seulement.
 *  Magasins : ceux des sociétés actives d'un adhérent actif, triés par code postal puis nom (UserRepository::getUserStores). */
export async function listAdminMembers(onlyActive = false) {
  await requireAdmin();
  return q<AdminMember>(
    `select ${MEMBER_COLS},
            coalesce((select json_agg(json_build_object('name', s.name, 'zip', s.zip_code) order by s.zip_code, s.name)
               from jc.user_company uc join jc.companies c on c.id = uc.company_id and c.is_active
               join jc.stores s on s.company_id = c.id and s.is_active join jc.country sc on sc.id = s.country_id
              where uc.user_id = u.id and u.is_active), '[]') mags
       from jc."user" u left join jc.country co on co.id = u.country_id left join jc.catalog_version cv on cv.id = u.catalog_version_id
      where u.roles like '%ROLE_MEMBER%' and (not $1 or u.is_active) order by u.adherent_code`, [onlyActive]);
}

/** Interrupteurs Mail / SMS de la liste (route user_set_accept de l'original). */
export async function setMemberAccept(id: number, type: "email" | "sms", accept: boolean) {
  await requireAdmin();
  await q(`update jc."user" set ${type === "sms" ? "accept_sms" : "accept_email"} = $2, updated_at = jc.now_paris()
    where id = $1 and roles like '%ROLE_MEMBER%'`, [id, accept]);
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
    `select ${MEMBER_COLS}, '[]'::json mags
       from jc."user" u left join jc.country co on co.id = u.country_id left join jc.catalog_version cv on cv.id = u.catalog_version_id
      where u.id = $1 and u.roles like '%ROLE_MEMBER%'`, [id]);
  return m ?? null;
}

/** Zones géographiques (table country de l'original), dans l'ordre de l'original. */
export async function listCountries() {
  return q<{ id: number; name: string }>(`select id, label name from jc.country order by id`);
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
