"use server";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/jc";
import { AUDIENCES } from "@/lib/news";
import { checkVisual, newVisualName, storeVisual } from "@/lib/visuals";
import { setFlash } from "../parts";

export type StrategyState = { error?: string; at?: number } | undefined;

export async function saveStrategy(id: number | null, _: StrategyState, form: FormData): Promise<StrategyState> {
  await requireAdmin();
  const title = String(form.get("title") ?? "").trim();
  const start = String(form.get("start_at") ?? ""), end = String(form.get("end_at") ?? "");
  const roles = AUDIENCES.map((a) => a.id).filter((r) => form.getAll("audience").includes(r));
  const file = form.get("image");
  const upload = file instanceof File && file.size > 0 ? file : null;
  const err = !title ? "Le titre est obligatoire."
    : !/^\d{4}-\d{2}-\d{2}$/.test(start) || !/^\d{4}-\d{2}-\d{2}$/.test(end) ? "Les dates de début et de fin sont obligatoires."
    : end < start ? "La date de fin doit être après la date de début." : !roles.length ? "Choisissez au moins un public cible."
    : !id && !upload ? "L'image est obligatoire." : upload ? checkVisual(upload) : null;
  if (err) return { error: err, at: Date.now() };
  let doc: { name: string; original: string } | null = null;
  if (upload) {
    doc = { name: newVisualName(title, upload), original: upload.name.slice(0, 255) };
    await storeVisual(doc.name, upload);
  }
  const vals = [title.slice(0, 255), `${start} 00:00:00`, `${end} 23:59:59`, JSON.stringify(roles)];
  let newId = id;
  if (id) await q(`update jc.communication_strategy set title = $2, start_at = $3, end_at = $4, target_audience = $5,
                    document = coalesce($6, document), document_name = coalesce($7, document_name), updated_at = jc.now_paris() where id = $1`,
    [id, ...vals, doc?.name ?? null, doc?.original ?? null]);
  else newId = Number((await q<{ id: number }>(`insert into jc.communication_strategy (title, start_at, end_at, target_audience, document, document_name, created_at, updated_at)
                values ($1, $2, $3, $4, $5, $6, jc.now_paris(), jc.now_paris()) returning id`, [...vals, doc!.name, doc!.original]))[0].id);
  await setFlash(id ? "La stratégie de communication a bien été modifiée." : "La stratégie de communication a bien été créée.");
  redirect(`/communication/strategie/${newId}`);
}

export async function deleteStrategy(id: number) {
  await requireAdmin();
  const [s] = await q<{ document: string | null }>(`delete from jc.communication_strategy where id = $1 returning document`, [id]);
  // Le visuel n'est plus utilisé par aucune autre stratégie : on le retire aussi.
  if (s?.document) await q(`delete from public.visuals v where v.name = $1 and not exists (select 1 from jc.communication_strategy c where c.document = $1)
                            and not exists (select 1 from jc.operations o where o.image = $1)`, [s.document]);
  await setFlash("La stratégie de communication a bien été supprimée.");
  redirect("/communication/strategie");
}
