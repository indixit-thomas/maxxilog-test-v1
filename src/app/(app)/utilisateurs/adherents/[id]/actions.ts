"use server";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/jc";

export type MemberFormState = { error?: string; values?: Record<string, string>; at?: number } | undefined;

export async function saveMember(id: number, _: MemberFormState, form: FormData): Promise<MemberFormState> {
  await requireAdmin();
  const values = Object.fromEntries(["country_id", "accept_email", "accept_sms", "email", "substitute"].map((k) => [k, String(form.get(k) ?? "")]));
  const fail = (error: string): MemberFormState => ({ error, values, at: Date.now() });
  const email = String(form.get("email") ?? "").trim();
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail("L'adresse e-mail n'est pas valide.");
  const subs = String(form.get("substitute") ?? "").split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  const bad = subs.find((s) => !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s));
  if (bad) return fail(`Contact suppléant invalide : ${bad}`);
  const zone = Number(form.get("country_id")) || null;
  if (!zone) return fail("La zone géographique est obligatoire.");
  if (!email) return fail("L'e-mail est obligatoire.");
  await q(
    `update jc."user" set country_id = $2, accept_email = $3, accept_sms = $4, email = $5, substitute = $6,
       is_substitute = $7, updated_at = jc.now_paris() where id = $1 and roles like '%ROLE_MEMBER%'`,
    [id, zone, form.get("accept_email") === "on", form.get("accept_sms") === "on", email || null, subs.length ? subs.join("\n") : null, subs.length > 0]);
  redirect("/utilisateurs/adherents");
}

/** Interrupteurs Mail / SMS de la liste des adhérents : enregistrement immédiat, comme l'original. */
export async function setAccept(id: number, type: "email" | "sms", accept: boolean) {
  const { setMemberAccept } = await import("@/lib/admin-members");
  await setMemberAccept(id, type, accept);
}
