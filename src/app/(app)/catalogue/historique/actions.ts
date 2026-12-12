"use server";
import { redirect } from "next/navigation";
import { duplicateForTest } from "@/lib/admin-jc";

export async function duplicate(form: FormData) {
  const slug = await duplicateForTest(Number(form.get("pack_id")));
  redirect(`/catalogue/historique?copie=${encodeURIComponent(slug)}`);
}
