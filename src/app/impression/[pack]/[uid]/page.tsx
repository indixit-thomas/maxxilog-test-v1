import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getMember } from "@/lib/member";
import { q } from "@/lib/jc";
import { getCompanies, getPoints, loadOrderContext } from "@/lib/commande";
import { Recap } from "@/components/espace/Recap";
import { PrintButton } from "./PrintButton";

async function Content({ params }: { params: Promise<{ pack: string; uid: string }> }) {
  const { pack: slug, uid: raw } = await params;
  const uid = Number(raw);
  if (!Number.isInteger(uid)) notFound();
  // Administrateur : toutes les commandes ; adhérent : uniquement la sienne.
  const me = await getCurrentUser();
  if (me.role !== "admin" && (await getMember()).jcUserId !== uid) notFound();
  const c = await loadOrderContext(uid, slug);
  if (!c?.order) notFound();
  const [u] = await q<{ name: string; surnames: string; code: string; civility: string | null }>(
    `select u.name, u.surnames, u.adherent_code code, c.short_label civility from jc."user" u left join jc.civility c on c.id = u.civility_id where u.id = $1`, [uid]);
  const storeIds = c.stores.map((s) => s.id);
  const [points, companies] = await Promise.all([getPoints(storeIds), getCompanies(uid)]);
  return (
    <main className="mx-auto max-w-[1000px] bg-white p-10 text-[#222] print:p-0">
      <div className="mb-6 flex items-start justify-between">
        <div>
          <img src="/img/logo.png" alt="Maxxilog" className="mb-4 h-[50px]" />
          <h1 className="text-[22px] font-semibold">Récapitulatif de commande</h1>
          <p className="text-[15px]">{c.pack.name}</p>
          <p className="mt-2 text-[14px]">{u?.civility} {u?.name} {u?.surnames} — adhérent {u?.code}</p>
          {c.order.updated_at && <p className="text-[13px] text-gray-500">Dernière modification : {c.order.updated_at}</p>}
        </div>
        <PrintButton />
      </div>
      <Recap slug={slug} editable={false} ops={c.ops} stores={c.stores} order={c.order} deliveries={c.deliveries} billings={c.billings}
        steps={c.steps} points={[...points.own, ...points.distributors]} companies={companies} />
    </main>
  );
}

export default function Page({ params }: PageProps<"/impression/[pack]/[uid]">) {
  return <Suspense fallback={<p className="p-8">Chargement…</p>}><Content params={params} /></Suspense>;
}
