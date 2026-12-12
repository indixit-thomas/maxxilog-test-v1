"use server";
import { refresh } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/jc";

/** Actions groupées de l'étape 1 sur les commandes des adhérents d'une campagne. */
export async function applyGroupAction(packId: number, userIds: number[], action: string) {
  await requireAdmin();
  const ids = userIds.filter(Number.isInteger);
  if (!Number.isInteger(packId) || !ids.length) return;
  if (action === "refus") {
    // « Pas de commande » sur toute la campagne : on crée la commande si l'adhérent n'en a pas encore.
    await q(`update jc.order_pack set no_order_all = true, is_draft = false, updated_at = now() where pack_id = $1 and user_id = any($2::bigint[])`, [packId, ids]);
    await q(`insert into jc.order_pack (pack_id, user_id, is_draft, no_order_all, cadenced_deliveries_refuse, type_pack, amount_repiquage, amount_options, created_at, updated_at)
             select $1, u, false, true, false, 3, 0, 0, now(), now() from unnest($2::bigint[]) u
              where not exists (select 1 from jc.order_pack o where o.pack_id = $1 and o.user_id = u)`, [packId, ids]);
  } else if (action === "rouvrir") {
    await q(`update jc.order_pack set no_order_all = false, is_draft = true, updated_at = now() where pack_id = $1 and user_id = any($2::bigint[])`, [packId, ids]);
  } else throw new Error("Action inconnue");
  refresh();
}
