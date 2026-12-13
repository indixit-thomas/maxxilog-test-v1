import "server-only";
import { q } from "./jc";
import { loadFollowup, type MemberFollowup } from "./admin-followup";
import { getOperations, loadOrderContext } from "./commande";
import { sendMessage, type Attachment, type SendResult } from "./messaging";
import { buildRecapPdf } from "./recap-pdf";
import { memberLoginLink } from "./tokens";
import * as T from "./mail-templates";

// Envois liés aux campagnes. Aucune vérification d'accès ici : chaque appelant fait la sienne.

export type PackRow = { id: number; name: string; slug: string; validity_start_date: string; validity_end_date: string | null;
  order_deadline: string | null; delivery_deadline: string | null; billing_deadline: string | null; cadenced_deliveries_deadline: string | null };
export const PACK = `id, name, slug, validity_start_date::text, validity_end_date::text, order_deadline::text, delivery_deadline::text,
  billing_deadline::text, cadenced_deliveries_deadline::text`;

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

/**
 * Canal d'origine : e-mail si l'adhérent accepte les e-mails (même s'il accepte aussi les SMS, par économie),
 * sinon SMS s'il les accepte, sinon rien. 1 = e-mail, 2 = SMS, 3 = les deux, 0 = aucun.
 */
export function autoChannel(m: Pick<MemberFollowup, "contact">) {
  return m.contact.email ? 1 : m.contact.sms ? 2 : 0;
}
export const recipients = (m: Pick<MemberFollowup, "contact">, com: number) =>
  ({ email: com & 1 ? m.contact.email : null, phone: com & 2 ? m.contact.sms : null });

/** Suppléants à mettre en copie des e-mails. */
/** Adresses de délégation : une par ligne (anciennes saisies : virgules ou points-virgules). */
const splitSubs = (v: string | null) => (v ?? "").split(/[\r\n,;]+/).map((x) => x.trim()).filter(Boolean);

export async function substitutes(userIds: number[]) {
  const rows = await q<{ id: number; substitute: string | null }>(`select id, substitute from jc."user" where id = any($1::bigint[])`, [userIds]);
  return new Map(rows.map((r) => [Number(r.id), splitSubs(r.substitute)]));
}

export const stepPath = (pack: string, etape: string) => `/espace/campagnes/${pack}/${etape}`;

// ------------------------------------------------------------------ annonce
export async function sendAnnouncement(packId: number, userIds?: number[]) {
  const pack = await getPackRow(packId);
  if (!pack) return [];
  const ops = await getOperations(packId);
  const members = (await packMembers(packId)).filter((m) => !userIds || userIds.includes(m.user_id));
  const cc = await substitutes(members.map((m) => m.user_id));
  const results: SendResult[] = [];
  for (const m of members) {
    const link = await memberLoginLink(m.user_id, stepPath(pack.slug, "etape-1"));
    const msg = T.newCampaign({ pack: pack.name, ops: ops.map((o) => o.name), deadline: pack.order_deadline, link });
    results.push(await sendMessage({ ...recipients(m, autoChannel(m)), cc: cc.get(m.user_id), ...msg, userId: m.user_id, operationId: ops[0]?.id }));
  }
  return results;
}

// ------------------------------------------------------------------ récapitulatif de fin de commande
/** Envoyé quand l'adhérent vient de terminer toutes les étapes de sa commande (rien s'il ne commande pas). */
export async function sendOrderRecap(jcUserId: number, packSlug: string) {
  const c = await loadOrderContext(jcUserId, packSlug);
  if (!c?.order || !c.steps.validated || c.order.no_order_all) return null;
  const [u] = await q<{ civility: string | null; name: string; surnames: string | null; substitute: string | null; c_email: string | null; c_sms: string | null }>(
    `select c.short_label civility, u.name, u.surnames, u.substitute,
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
  if (!lines.length) return null;
  const link = await memberLoginLink(jcUserId, stepPath(c.pack.slug, "recapitulatif"));
  const msg = T.orderRecap({ person: { civility: u.civility, name: u.name, surnames: u.surnames }, pack: c.pack.name, ops: c.ops.map((o) => o.name),
    lines, total: c.order.amount_repiquage + c.order.amount_options, link });
  const contact = { contact: { email: u.c_email, sms: u.c_sms } };
  // Comme l'outil d'origine, le récapitulatif PDF est joint à l'e-mail ; s'il ne peut pas être produit, l'e-mail part sans.
  let attachments: Attachment[] = [];
  try {
    const pdf = await buildRecapPdf(jcUserId, packSlug);
    if (pdf) attachments = [{ name: pdf.filename, content: pdf.buffer }];
  } catch (e) { console.error("Récapitulatif PDF :", e); }
  return sendMessage({ ...recipients(contact, autoChannel(contact)), cc: splitSubs(u.substitute), ...msg, attachments,
    userId: jcUserId, orderId: c.order.id, operationId: c.ops[0]?.id });
}
