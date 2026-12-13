import "server-only";
import { q, today } from "./jc";
import { getOperations } from "./commande";
import type { MemberFollowup } from "./admin-followup";
import { appUrl, sendMessage, type SendResult } from "./messaging";
import { memberLoginLink } from "./tokens";
import * as T from "./mail-templates";
import { PACK, type PackRow, autoChannel, packMembers, recipients, stepPath, substitutes } from "./campaign-messages";

/*
 * Relances, comme dans l'outil d'origine (table jc.alert_stack) :
 *  - deux jours avant chaque relance automatique (J-15, J-10, J-5 avant la date butoir de l'étape), une ligne est préparée
 *    par adhérent en retard, NON autorisée, et les administrateurs sont prévenus ;
 *  - un administrateur autorise (ou supprime) ces lignes dans Communication → Gestion des relances ;
 *  - les lignes autorisées partent le jour prévu (passages de 10 h et 17 h) ; envoyée → supprimée, échec → réessayée.
 *  - l'annonce d'une nouvelle campagne est préparée déjà autorisée, pour sa date d'ouverture.
 */
export type AlertType = T.AlertType;
export const STEP_TYPES = [17, 18, 19, 20] as const;
type StepType = (typeof STEP_TYPES)[number];
const DEADLINE: Record<StepType, keyof PackRow> = {
  17: "order_deadline", 18: "delivery_deadline", 19: "billing_deadline", 20: "cadenced_deliveries_deadline",
};
const ETAPE: Record<AlertType, string> = { 16: "etape-1", 17: "etape-1", 18: "etape-2", 19: "etape-3", 20: "etape-4" };
export const TOPIC: Record<StepType, string> = { 17: "commande", 18: "livraison", 19: "facturation", 20: "validation du devis transport" };
export const COM_LABEL: Record<number, string> = { 1: "E-mail", 2: "SMS", 3: "SMS + e-mail" };
export const DEFAULT_DAYS = [15, 10, 5];

const addDays = (d: string, n: number) => new Date(Date.parse(d) + n * 86400000).toISOString().slice(0, 10);
const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86400000);

/** L'adhérent n'a pas terminé l'étape visée (un refus de commander vaut « terminé »). */
export function isLate(m: MemberFollowup, type: AlertType) {
  if (m.order?.no_order_all) return false;
  if (type === 16) return true;
  if (type === 17) return !m.steps.s1;
  if (!m.steps.s1) return false; // pas encore commandé : c'est la relance « commande » qui s'en charge
  if (type === 18) return !m.steps.s2;
  if (type === 19) return !m.steps.s3;
  return m.steps.has4 && !m.steps.s4;
}
/** Première étape non terminée : sujet d'une relance manuelle. */
export const firstLateType = (m: MemberFollowup) => STEP_TYPES.find((t) => isLate(m, t)) ?? null;

// ------------------------------------------------------------------ réglages par campagne
export type Setting = { pack_id: number; enabled: boolean; days: number[] };
export const parseDays = (s: string) => [...new Set(s.split(/[\s,;]+/).map(Number).filter((n) => Number.isInteger(n) && n >= 1 && n <= 60))].sort((a, b) => b - a);
export async function getSettings(packIds: number[]): Promise<Setting[]> {
  const rows = await q<{ pack_id: number; enabled: boolean; days: string }>(
    `select pack_id, enabled, days from public.reminder_settings where pack_id = any($1::int[])`, [packIds]);
  return packIds.map((id) => {
    const r = rows.find((x) => x.pack_id === id);
    return { pack_id: id, enabled: r?.enabled ?? true, days: r ? parseDays(r.days) : DEFAULT_DAYS };
  });
}

/** Campagnes concernées : ouvertes ou à venir. */
export async function activePacks(day = today()) {
  return q<PackRow>(`select ${PACK} from jc.pack where validity_end_date >= $1::date order by validity_start_date, id`, [day]);
}

// ------------------------------------------------------------------ file d'attente
/** Ajoute une relance par adhérent (sans doublon pour la même campagne, le même type, le même J et la même date). */
export async function queue(a: { packId: number; type: AlertType; nbDays: number; date: string; users: { id: number; com: number }[];
  allowed: boolean; /** relance manuelle : texte complémentaire, éventuellement vide */ text?: string }) {
  if (!a.users.length) return 0;
  const opId = (await getOperations(a.packId))[0]?.id ?? null;
  const r = await q(
    `insert into jc.alert_stack (user_id, pack_id, operation_id, nb_days, date, type_alert, type_com, text_specific, is_forced, is_allowed, created_at, updated_at)
     select t.u, $1, $2, $3, $4::date, $5, t.c, $6, false, $7, jc.now_paris(), jc.now_paris() from unnest($8::bigint[], $9::int[]) t(u, c)
      where not exists (select 1 from jc.alert_stack s where s.pack_id = $1 and s.user_id = t.u and s.type_alert = $5
                          and s.nb_days = $3 and s.date = $4::date and s.text_specific is not distinct from $6)
     returning id`,
    [a.packId, opId, a.nbDays, a.date, a.type, a.text === undefined ? null : a.text.trim(), a.allowed, a.users.map((u) => u.id), a.users.map((u) => u.com)]);
  return r.length;
}

/** Adhérents pour qui cette relance n'a encore jamais été préparée : une relance supprimée par un administrateur n'est pas recréée. */
async function firstTime<U extends { id: number }>(prefix: string, users: U[]) {
  if (!users.length) return users;
  const r = await q<{ key: string }>(`insert into public.message_dedup (key) select unnest($1::text[]) on conflict do nothing returning key`,
    [users.map((u) => `${prefix}:${u.id}`)]);
  const fresh = new Set(r.map((x) => x.key));
  return users.filter((u) => fresh.has(`${prefix}:${u.id}`));
}

const admins = () => q<{ email: string }>(`select email from public.users where role = 'admin' and actif`);

/** Préparation (deux jours avant), annonces, avis et listes J-2 aux administrateurs. */
async function prepare(day: string, log: string[], all: SendResult[]) {
  const packs = await activePacks(day);
  const settings = await getSettings(packs.map((p) => p.id));
  const adm = await admins();
  for (const p of packs) {
    const members = await packMembers(p.id);
    if (!members.length) continue;
    // Annonce de la campagne, déjà autorisée, pour son jour d'ouverture
    if (p.validity_start_date >= day && p.validity_start_date <= addDays(day, 2)) {
      const n = await queue({ packId: p.id, type: 16, nbDays: 0, date: p.validity_start_date, allowed: true,
        users: await firstTime(`prep:${p.id}:16:${p.validity_start_date}`, members.filter((m) => isLate(m, 16)).map((m) => ({ id: m.user_id, com: autoChannel(m) })).filter((u) => u.com)) });
      if (n) log.push(`${p.name} : annonce préparée pour ${n} adhérent(s) (envoi le ${T.frDate(p.validity_start_date)})`);
    }
    const s = settings.find((x) => x.pack_id === p.id)!;
    for (const type of STEP_TYPES) {
      const dl = p[DEADLINE[type]] as string | null;
      if (!dl || (type === 20 && !members.some((m) => m.steps.has4))) continue;
      const late = members.filter((m) => isLate(m, type));
      if (s.enabled) for (const j of s.days) {
        const date = addDays(dl, -j);
        if (date < day || date > addDays(day, 2) || date < p.validity_start_date) continue;
        const n = await queue({ packId: p.id, type, nbDays: j, date, allowed: false,
          users: await firstTime(`prep:${p.id}:${type}:${j}:${date}`, late.map((m) => ({ id: m.user_id, com: autoChannel(m) })).filter((u) => u.com)) });
        if (!n) continue;
        log.push(`${p.name} : relance ${T.ALERT_LABEL[type]} J-${j} préparée pour ${n} adhérent(s), à autoriser`);
        const link = `${appUrl()}/communication/relances?campagne=${p.id}&type=${type}&j=${j}&date=${date}`;
        const msg = T.adminPlannedReminder({ pack: p.name, date, type, daysLeft: j, count: n, link });
        for (const a of adm) all.push(await sendMessage({ email: a.email, ...msg, dedupKey: `avis:${p.id}:${type}:${j}:${date}:${a.email}` }));
      }
      // Liste J-2 des adhérents à relancer par téléphone (commande et livraisons)
      if ((type === 17 || type === 18) && daysBetween(day, dl) === 2 && late.length) {
        const msg = T.adminLateList({ pack: p.name, type, members: late.map((m) => ({ code: m.code, name: m.name, surnames: m.surnames, phone: m.phone, mobile: m.mobile })) });
        const r = [];
        for (const a of adm) r.push(await sendMessage({ email: a.email, ...msg, dedupKey: `liste:${p.id}:${type}:${day}:${a.email}` }));
        all.push(...r);
        if (r.some((x) => x.email !== "ignore")) log.push(`${p.name} : liste J-2 (${TOPIC[type]}) envoyée aux administrateurs`);
      }
    }
  }
}

type Row = { id: number; user_id: number; pack_id: number; type_alert: AlertType; type_com: number; nb_days: number; text_specific: string | null };

/** Envoi des relances autorisées du jour (ou de la veille si un passage a été manqué), et nouvel essai de celles en échec. */
async function send(day: string, log: string[], all: SendResult[]) {
  const rows = await q<Row>(
    `select a.id, a.user_id, a.pack_id, a.type_alert, a.type_com, a.nb_days, a.text_specific from jc.alert_stack a join jc.pack p on p.id = a.pack_id
      where p.validity_end_date >= $1::date and a.type_alert between 16 and 20 and a.user_id is not null
        and ((a.is_allowed and a.date between $1::date - 1 and $1::date) or (a.is_forced and a.date between $1::date - 7 and $1::date))
      order by a.pack_id, a.type_alert, a.id`, [day]);
  for (const packId of [...new Set(rows.map((r) => Number(r.pack_id)))]) {
    const [p] = await q<PackRow>(`select ${PACK} from jc.pack where id = $1`, [packId]);
    const ops = (await getOperations(packId)).map((o) => o.name);
    const members = new Map((await packMembers(packId)).map((m) => [m.user_id, m]));
    const mine = rows.filter((r) => Number(r.pack_id) === packId);
    const cc = await substitutes(mine.map((r) => Number(r.user_id)));
    let sent = 0, done = 0, failed = 0;
    for (const r of mine) {
      const m = members.get(Number(r.user_id));
      const type = Number(r.type_alert) as AlertType;
      // Adhérent plus ciblé, ou étape terminée depuis : la relance n'a plus lieu d'être
      if (!m || !isLate(m, type)) { await q(`delete from jc.alert_stack where id = $1`, [r.id]); done++; continue; }
      const link = await memberLoginLink(m.user_id, stepPath(p.slug, ETAPE[type]));
      const msg = type === 16
        ? T.newCampaign({ pack: p.name, ops, deadline: p.order_deadline, link })
        : T.packReminder({ type, person: m, pack: p.name, ops, daysLeft: Math.max(daysBetween(day, (p[DEADLINE[type]] as string) ?? day), 0), link, text: r.text_specific });
      const res = await sendMessage({ ...recipients(m, Number(r.type_com)), cc: cc.get(m.user_id), ...msg,
        userId: m.user_id, operationId: null, orderId: m.order?.id });
      all.push(res);
      if (res.email === "erreur" || res.sms === "erreur") { await q(`update jc.alert_stack set is_forced = true, updated_at = jc.now_paris() where id = $1`, [r.id]); failed++; }
      else { await q(`delete from jc.alert_stack where id = $1`, [r.id]); if (res.email !== "ignore" || res.sms !== "ignore") sent++; }
    }
    log.push(`${p.name} : ${sent} relance(s) envoyée(s)${done ? `, ${done} devenue(s) inutile(s)` : ""}${failed ? `, ${failed} en échec (nouvel essai au prochain passage)` : ""}`);
  }
}

/** Passage de 10 h et 17 h. Peut être relancé sans risque de doublon. */
export async function runDailyReminders(day = today()) {
  const log: string[] = [];
  const all: SendResult[] = [];
  await prepare(day, log, all);
  await send(day, log, all);
  return { day, log, results: all };
}

// ------------------------------------------------------------------ écran « Gestion des relances »
export type Group = { pack_id: number; pack: string; type_alert: AlertType; nb_days: number; date: string; manual: boolean; pending: number; allowed: number; forced: number };
export async function queueGroups(day = today()) {
  return q<Group>(
    `select a.pack_id, p.name pack, a.type_alert, a.nb_days, a.date::text, (a.text_specific is not null) manual,
            count(*) filter (where not a.is_allowed)::int pending, count(*) filter (where a.is_allowed)::int allowed, count(*) filter (where a.is_forced)::int forced
       from jc.alert_stack a join jc.pack p on p.id = a.pack_id
      where p.validity_end_date >= $1::date and a.type_alert between 16 and 20 and a.date >= $1::date - 7
      group by 1, 2, 3, 4, 5, 6 order by 5, 2, 3`, [day]);
}

export type QueueRow = { id: number; user_id: number; adherent: string; stores: string; type_com: number; is_allowed: boolean; is_forced: boolean; text_specific: string | null };
export async function queueRows(f: { packId: number; type: number; nbDays: number; date: string }) {
  return q<QueueRow>(
    `select a.id, a.user_id, concat_ws(' ', c.short_label, u.name, u.surnames) adherent,
            coalesce((select string_agg(s.name, ', ' order by s.name) from jc.stores s join jc.user_company uc on uc.company_id = s.company_id where uc.user_id = u.id and s.is_active), '') stores,
            a.type_com, a.is_allowed, a.is_forced, a.text_specific
       from jc.alert_stack a join jc."user" u on u.id = a.user_id left join jc.civility c on c.id = u.civility_id
      where a.pack_id = $1 and a.type_alert = $2 and a.nb_days = $3 and a.date = $4::date order by u.name, u.surnames`,
    [f.packId, f.type, f.nbDays, f.date]);
}

export type Planned = { pack: PackRow; date: string; type: StepType; daysLeft: number; count: number; enabled: boolean };
/** Calendrier : relances automatiques des `horizon` prochains jours (nombre d'adhérents en retard aujourd'hui). */
export async function calendar(horizon = 45, day = today()): Promise<Planned[]> {
  const packs = await activePacks(day);
  const settings = await getSettings(packs.map((p) => p.id));
  const out: Planned[] = [];
  for (const p of packs) {
    const s = settings.find((x) => x.pack_id === p.id)!;
    const members = await packMembers(p.id);
    if (!members.length) continue;
    for (const type of STEP_TYPES) {
      const dl = p[DEADLINE[type]] as string | null;
      if (!dl || (type === 20 && !members.some((m) => m.steps.has4))) continue;
      for (const j of s.days) {
        const date = addDays(dl, -j);
        if (date < day || date > addDays(day, horizon) || date < p.validity_start_date) continue;
        out.push({ pack: p, date, type, daysLeft: j, count: members.filter((m) => isLate(m, type)).length, enabled: s.enabled });
      }
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}
