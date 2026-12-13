"use server";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { sanitizeHtml } from "@/lib/html";
import { substitutes } from "@/lib/campaign-messages";
import { groupMembers } from "@/lib/group-mail";
import { freeMessage } from "@/lib/mail-templates";
import { sendMessage, summarize, type SendResult } from "@/lib/messaging";
import { setFlash } from "./parts";

export type GroupMailState = { error?: string; at?: number } | undefined;

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** Mails groupés : même message à chaque adhérent coché, précédé de « Bonjour {civilité} {nom}, » (modèle SingleMail d'origine). */
export async function sendGroupMail(_: GroupMailState, form: FormData): Promise<GroupMailState> {
  await requireAdmin();
  const subject = String(form.get("subject") ?? "").trim();
  const content = sanitizeHtml(String(form.get("content") ?? ""));
  let ids: number[] = [];
  try { ids = (JSON.parse(String(form.get("members") ?? "[]")) as unknown[]).map(Number).filter(Number.isInteger); } catch { /* liste vide */ }
  const err = !subject ? "Le sujet est obligatoire." : content.replace(/<[^>]+>/g, "").trim().length < 2 ? "Le contenu est obligatoire."
    : !ids.length ? "Cochez au moins un adhérent dans la liste des membres." : null;
  if (err) return { error: err, at: Date.now() };
  const members = (await groupMembers()).filter((m) => ids.includes(Number(m.id)));
  const cc = await substitutes(members.map((m) => Number(m.id)));
  const results: SendResult[] = [];
  for (const m of members) {
    const hello = `<p>Bonjour ${esc([m.civility, m.name].filter(Boolean).join(" "))},</p>`;
    const msg = freeMessage({ subject: subject.slice(0, 200), bodyHtml: hello + content });
    results.push(await sendMessage({ email: m.email, cc: cc.get(Number(m.id)), subject: msg.subject, html: msg.html, userId: Number(m.id) }));
  }
  const ok = results.filter((r) => r.email === "envoye" || r.email === "simule").length;
  await setFlash(`${ok}/${members.length} mails ont été envoyés. Détail : ${summarize(results)}.`);
  redirect("/communication");
}
