"use server";
import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/jc";
import { sanitizeHtml } from "@/lib/html";
import { AUDIENCES } from "@/lib/news";

export type NewsState = { error?: string; at?: number } | undefined;

export async function saveNews(id: number | null, _: NewsState, form: FormData): Promise<NewsState> {
  await requireAdmin();
  const title = String(form.get("title") ?? "").trim();
  const content = sanitizeHtml(String(form.get("content") ?? ""));
  const start = String(form.get("start_at") ?? ""), end = String(form.get("end_at") ?? "");
  const roles = AUDIENCES.map((a) => a.id).filter((r) => form.get(`aud_${r}`) === "on");
  const err = !title ? "Le titre est obligatoire." : content.replace(/<[^>]+>/g, "").trim().length < 2 ? "Le message est obligatoire."
    : !/^\d{4}-\d{2}-\d{2}$/.test(start) || !/^\d{4}-\d{2}-\d{2}$/.test(end) ? "Les dates de début et de fin sont obligatoires."
    : end < start ? "La date de fin doit être après la date de début." : !roles.length ? "Choisissez au moins un public." : null;
  if (err) return { error: err, at: Date.now() };
  const vals = [title.slice(0, 255), content, `${start} 00:00:00`, `${end} 23:59:59`, JSON.stringify(roles), form.get("is_promoted") === "on", form.get("is_urgent") === "on", null];
  if (id) await q(`update jc.news set title = $2, content = $3, start_at = $4, end_at = $5, target_audience = $6, is_promoted = $7, is_urgent = $8,
                    updated_by = $9, updated_at = jc.now_paris() where id = $1`, [id, ...vals]);
  else await q(`insert into jc.news (title, content, start_at, end_at, target_audience, is_promoted, is_urgent, created_by, updated_by, created_at, updated_at)
                values ($1, $2, $3, $4, $5, $6, $7, $8, $8, jc.now_paris(), jc.now_paris())`, vals);
  redirect("/communication/actualites");
}

export async function deleteNews(id: number) {
  await requireAdmin();
  await q(`delete from jc.news where id = $1`, [id]);
  refresh();
}
