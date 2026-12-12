"use server";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { setActAs } from "@/lib/session";
import { q } from "@/lib/jc";

/** Admin : consulter l'espace d'un adhérent (version de test). */
export async function startActAs(form: FormData) {
  await requireAdmin();
  const id = Number(form.get("jc_user_id"));
  const [u] = await q(`select id from jc."user" where id = $1 and roles like '%ROLE_MEMBER%' and is_active`, [id]);
  if (!u) redirect("/utilisateurs/espace-adherent");
  await setActAs(id);
  const next = String(form.get("next") ?? "");
  redirect(/^\/espace(\/[a-z0-9\-\/]*)?$/i.test(next) ? next : "/espace");
}

export async function stopActAs() {
  await requireAdmin();
  await setActAs(undefined);
  redirect("/utilisateurs/espace-adherent");
}
