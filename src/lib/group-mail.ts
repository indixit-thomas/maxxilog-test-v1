import "server-only";
import { q } from "./jc";

// Mails groupés (écran « Mails groupés » d'origine) : adhérents actifs, avec leurs magasins « NOM (département) ».
/** Magasins actifs d'un adhérent, « NOM (département) » comme dans l'outil d'origine (UserService::getStoresForUser). */
export const storesSql = (user: string) => `coalesce((select string_agg(s.name || ' (' || case when s.zip_code ~ '^[0-9]+$' and left(s.zip_code, 2) in ('97', '98') then left(s.zip_code, 3)
      when s.zip_code ~ '^[0-9]+$' then left(s.zip_code, 2) else coalesce(s.zip_code, '') end || ')', ', ' order by s.zip_code, s.name)
    from jc.user_company uc join jc.companies co on co.id = uc.company_id and co.is_active
    join jc.stores s on s.company_id = co.id and s.is_active where uc.user_id = ${user}.id), '')`;

export type GroupMember = { id: number; civility: string | null; name: string; surnames: string | null; email: string | null; stores: string };

export const groupMembers = () => q<GroupMember>(
  `select u.id, c.label civility, u.name, u.surnames, u.email,
          ${storesSql("u")} stores
     from jc."user" u left join jc.civility c on c.id = u.civility_id
    where u.roles like '%"ROLE_MEMBER"%' and u.is_active
    order by u.name, u.surnames`);
