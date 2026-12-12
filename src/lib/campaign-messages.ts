import "server-only";
import { q, today } from "./jc";
import { loadFollowup, type MemberFollowup } from "./admin-followup";
import { getOperations, loadOrderContext } from "./commande";
import { appUrl, sendMessage, type SendResult } from "./messaging";
import { memberLoginLink } from "./tokens";
import * as T from "./mail-templates";

// Envois liés aux campagnes. Aucune vérification d'accès ici : chaque appelant fait la sienne.

type PackRow = { id: number; name: string; slug: string; validity_start_date: string; validity_end_date: string | null;
  order_deadline: string | null; delivery_deadline: string | null; billing_deadline: string | null };
const PACK = `id, name, slug, validity_start_date::text, validity_end_date::text, order_deadline::text, delivery_deadline::text, billing_deadline::text`;

export async function getPackRow(packId: number) {
  const [p] = await q<PackRow>(`select ${PACK} from jc.pack where id = $1`, [packId]);
  return p ?? null;
}

/** Adhérents ciblés par une campagne, avec l'état de leurs étapes. */
export async function packMembers(packId: number): Promise<MemberFollowup[]> {
  const ops = await getOperations(packId);
  if (!ops.length) return [];
  const f = await loadFollowup(ops[0].slug, packId);
  return f?.members ?? [];
}

const person = (m: Pick<MemberFollowup, "civility" | "name" | "surnames">) => ({ civility: m.civility, name: m.name, surnames: m.surnames });
const stepPath = (pack: string, etape: string) => `/espace/campagnes/${pack}/${etape}`;

// ------------------------------------------------------------------ annonce
export async function sendAnnouncement(packId: number, userIds?: number[]) {
  const pack = await getPackRow(packId);
  if (!pack) return [];
  const ops = await getOperations(packId);
  const members = (await packMembers(packId)).filter((m) => !userIds || userIds.includes(m.user_id));
  const results: SendResult[] = [];
  for (const m of members) {
    const link = await memberLoginLink(m.user_id, stepPath(pack.slug, "etape-1"));
    const msg = T.newCampaign({ pack: pack.name, ops: ops.map((o) => o.name), deadline: pack.order_deadline, link });
    results.push(await sendMessage({ email: m.contact.email, phone: m.contact.sms, ...msg, userId: m.user_id, operationId: ops[0]?.id }));
  }
  return results;
}

// ------------------------------------------------------------------ confirmation de commande
export async function sendOrderConfirmation(jcUserId: number, packSlug: string, modified: boolean) {
  const c = await loadOrderContext(jcUserId, packSlug);
  if (!c?.order) return null;
  const [u] = await q<{ civility: string | null; name: string; surnames: string | null; c_email: string | null; c_sms: string | null }>(
    `select c.short_label civility, u.name, u.surnames,
            case when u.accept_email then coalesce(nullif(trim(u.preferred_email), ''), nullif(trim(u.email), '')) end c_email,
            case when u.accept_sms then coalesce(nullif(trim(u.preferred_sms), ''), nullif(trim(u.cellphone), '')) end c_sms
       from jc."user" u left join jc.civility c on c.id = u.civility_id where u.id = $1`, [jcUserId]);
  if (!u) return null;
  const reps = await q<{ id: number; label: string }>(
    `select r.id, t.name label from jc.repiquages r join jc.repiquage_types t on t.id = r.repiquage_type_id where r.id = any($1::bigint[])`,
    [c.order.lines.map((l) => l.repiquage_id).filter(Boolean)]);
  const lines = c.order.lines.filter((l) => !l.no_order && l.qs + l.qp + l.qo > 0).map((l) => ({
    op: c.ops.find((o) => o.id === l.operation_id)?.name ?? "",
    store: c.stores.find((s) => s.id === l.store_id)?.name ?? "",
    qs: l.qs, qp: l.qp, qo: l.qo, repiquage: reps.find((r) => r.id === l.repiquage_id)?.label ?? null, amount: l.price,
  }));
  const link = await memberLoginLink(jcUserId, stepPath(c.pack.slug, "recapitulatif"));
  const msg = T.orderConfirmation({ person: { civility: u.civility, name: u.name, surnames: u.surnames }, pack: c.pack.name, modified,
    noOrder: c.order.no_order_all || !lines.length, lines, total: c.order.amount_repiquage + c.order.amount_options, link });
  return sendMessage({ email: u.c_email, phone: u.c_sms, ...msg, userId: jcUserId, orderId: c.order.id, operationId: c.ops[0]?.id });
}

// ------------------------------------------------------------------ relances
export type Step = T.ReminderStep;
const DEADLINE: Record<Step, keyof PackRow> = { commande: "order_deadline", livraison: "delivery_deadline", facturation: "billing_deadline" };
const ETAPE: Record<Step, string> = { commande: "etape-1", livraison: "etape-2", facturation: "etape-3" };

/** Adhérents qui n'ont pas terminé une étape (un refus de commander vaut « terminé »). */
export function lateMembers(members: MemberFollowup[], step: Step) {
  return members.filter((m) => {
    const o = m.order;
    if (o?.no_order_all) return false;
    if (step === "commande") return !m.steps.s1;
    if (!m.steps.s1) return false; // pas encore commandé : c'est la relance « commande » qui s'en charge
    return step === "livraison" ? !m.steps.s2 : !m.steps.s3;
  });
}

const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86400000);

export async function sendStepReminder(pack: PackRow, step: Step, members: MemberFollowup[], opts: { dedupDate?: string; sms?: boolean; ref?: string } = {}) {
  const deadline = pack[DEADLINE[step]] as string | null;
  if (!deadline) return [];
  const daysLeft = Math.max(daysBetween(opts.ref ?? today(), deadline), 0);
  const opId = (await getOperations(pack.id))[0]?.id;
  const results: SendResult[] = [];
  for (const m of members) {
    const link = await memberLoginLink(m.user_id, stepPath(pack.slug, ETAPE[step]));
    const msg = T.memberReminder({ person: person(m), pack: pack.name, step, daysLeft, deadline, link, noOrderLink: link });
    results.push(await sendMessage({
      email: m.contact.email, phone: opts.sms === false ? null : m.contact.sms, ...msg, userId: m.user_id, operationId: opId, orderId: m.order?.id,
      dedupKey: opts.dedupDate ? `relance:${pack.id}:${step}:${opts.dedupDate}:${m.user_id}` : undefined,
    }));
  }
  return results;
}

// ------------------------------------------------------------------ relances automatiques
export type Setting = { pack_id: number; enabled: boolean; days: number[]; sms: boolean };
export async function getSettings(packIds: number[]): Promise<Setting[]> {
  const rows = await q<{ pack_id: number; enabled: boolean; days: string; sms: boolean }>(
    `select pack_id, enabled, days, sms from public.reminder_settings where pack_id = any($1::int[])`, [packIds]);
  return packIds.map((id) => {
    const r = rows.find((x) => x.pack_id === id);
    return { pack_id: id, enabled: r?.enabled ?? true, sms: r?.sms ?? true, days: parseDays(r?.days ?? "10,5,1") };
  });
}
export const parseDays = (s: string) => [...new Set(s.split(/[\s,;]+/).map(Number).filter((n) => Number.isInteger(n) && n >= 0 && n <= 60))].sort((a, b) => b - a);

const addDays = (d: string, n: number) => new Date(Date.parse(d) + n * 86400000).toISOString().slice(0, 10);

/** Campagnes concernées : ouvertes ou à venir. */
export async function activePacks() {
  return q<PackRow>(`select ${PACK} from jc.pack where pack_version = 3 and coalesce(validity_end_date, order_deadline, now()::date) >= $1::date
                      order by validity_start_date`, [today()]);
}

export type Planned = { pack: PackRow; date: string; step: Step; daysLeft: number; count: number; enabled: boolean };
/** Relances prévues dans les `horizon` prochains jours (le nombre d'adhérents est celui d'aujourd'hui). */
export async function plannedReminders(horizon = 30): Promise<Planned[]> {
  const t = today();
  const packs = await activePacks();
  const settings = await getSettings(packs.map((p) => p.id));
  const out: Planned[] = [];
  for (const p of packs) {
    const s = settings.find((x) => x.pack_id === p.id)!;
    const members = await packMembers(p.id);
    if (!members.length) continue;
    for (const step of ["commande", "livraison", "facturation"] as Step[]) {
      const dl = p[DEADLINE[step]] as string | null;
      if (!dl) continue;
      for (const d of s.days) {
        const date = addDays(dl, -d);
        if (date < t || date > addDays(t, horizon) || date < p.validity_start_date) continue;
        out.push({ pack: p, date, step, daysLeft: d, count: lateMembers(members, step).length, enabled: s.enabled });
      }
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

/** Traitement quotidien : relances du jour, listes J-2 et avis aux administrateurs. Peut être relancé sans risque de doublon. */
export async function runDailyReminders(day = today()) {
  const packs = await activePacks();
  const settings = await getSettings(packs.map((p) => p.id));
  const admins = await q<{ email: string }>(`select email from public.users where role = 'admin' and actif`);
  const log: string[] = [];
  const all: SendResult[] = [];
  for (const p of packs) {
    const s = settings.find((x) => x.pack_id === p.id)!;
    if (!s.enabled || day < p.validity_start_date) continue;
    const members = await packMembers(p.id);
    if (!members.length) continue;
    const tomorrow: { step: Step; daysLeft: number; count: number }[] = [];
    for (const step of ["commande", "livraison", "facturation"] as Step[]) {
      const dl = p[DEADLINE[step]] as string | null;
      if (!dl) continue;
      const left = daysBetween(day, dl);
      const late = lateMembers(members, step);
      if (s.days.includes(left) && late.length) {
        const r = await sendStepReminder(p, step, late, { dedupDate: day, sms: s.sms, ref: day });
        all.push(...r);
        const sent = r.filter((x) => x.email !== "ignore" || x.sms !== "ignore").length;
        if (sent) log.push(`${p.name} : relance ${step} J-${left} → ${sent} adhérent(s)`);
      }
      if (left === 2 && step !== "facturation" && late.length) {
        const msg = T.adminLateList({ pack: p.name, step, members: late.map((m) => ({ name: `${m.name} ${m.surnames ?? ""}`.trim(), code: m.code, email: m.email, phone: m.mobile ?? m.phone })) });
        const r = [];
        for (const a of admins) r.push(await sendMessage({ email: a.email, ...msg, dedupKey: `liste:${p.id}:${step}:${day}:${a.email}` }));
        all.push(...r);
        if (r.some((x) => x.email !== "ignore")) log.push(`${p.name} : liste J-2 (${step}) envoyée aux administrateurs`);
      }
      if (s.days.includes(left - 1) && late.length && addDays(day, 1) >= p.validity_start_date) tomorrow.push({ step, daysLeft: left - 1, count: late.length });
    }
    if (tomorrow.length) {
      const msg = T.adminPlannedReminder({ pack: p.name, date: addDays(day, 1), items: tomorrow });
      const r = [];
      for (const a of admins) r.push(await sendMessage({ email: a.email, ...msg, dedupKey: `avis:${p.id}:${day}:${a.email}` }));
      all.push(...r);
      if (r.some((x) => x.email !== "ignore")) log.push(`${p.name} : avis de relance du ${T.frDate(addDays(day, 1))} envoyé aux administrateurs`);
    }
  }
  return { day, log, results: all };
}

export const loginUrl = () => `${appUrl()}/connexion`;
