"use server";
import { refresh } from "next/cache";
import { updateStatuts } from "@/lib/data";
import { STATUTS_COMMANDE } from "@/db/schema";

export async function applyGroupAction(ids: number[], statut: string) {
  if (!(STATUTS_COMMANDE as readonly string[]).includes(statut)) throw new Error("Statut invalide");
  await updateStatuts(ids.filter(Number.isInteger), statut);
  refresh();
}
