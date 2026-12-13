import { Suspense } from "react";
import Link from "next/link";
import { FaPencilAlt, FaPlusCircle } from "react-icons/fa";
import { Card, PageTitle, fmtDate } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { today } from "@/lib/jc";
import { AUDIENCES, audiences, listNews } from "@/lib/news";
import { CommTabs } from "../parts";
import { deleteNews } from "./actions";
import { DeleteNews } from "./NewsForm";

async function List() {
  await requireAdmin();
  const rows = await listNews();
  const t = today();
  if (!rows.length) return <p className="p-6 text-gray-600">Aucune actualité.</p>;
  return (
    <table className="w-full text-[14px]">
      <thead><tr className="bg-[#eef2f9] text-left"><th className="p-3">Titre</th><th className="p-3">Affichage</th><th className="p-3">Public</th><th className="p-3">Options</th><th className="p-3">État</th><th className="p-3"></th></tr></thead>
      <tbody>
        {rows.map((n) => (
          <tr key={n.id} className="border-t">
            <td className="p-3 font-semibold">{n.title}</td>
            <td className="p-3">du {fmtDate(n.start_at)} au {fmtDate(n.end_at)}</td>
            <td className="p-3">{audiences(n).map((r) => AUDIENCES.find((a) => a.id === r)?.label ?? r).join(", ")}</td>
            <td className="p-3">{[n.is_promoted && "À la une", n.is_urgent && "Urgente"].filter(Boolean).join(", ")}</td>
            <td className="p-3">{n.end_at < t ? <span className="text-gray-500">Terminée</span> : n.start_at > t ? <span className="text-amber-700">À venir</span> : <span className="text-green-700">En ligne</span>}</td>
            <td className="p-3"><span className="flex items-center gap-5">
              <Link href={`/communication/actualites/${n.id}`} title="Modifier" className="text-[18px] text-[#f5b800]"><FaPencilAlt /></Link>
              <DeleteNews id={n.id} action={deleteNews} /></span></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function Page() {
  return (
    <>
      <PageTitle dot={false}>Communication</PageTitle>
      <CommTabs active="/communication/actualites" />
      <Card title="Actualités" actions={<Link href="/communication/actualites/nouveau" className="flex items-center gap-2"><FaPlusCircle className="text-gray-500" /> Ajouter une actualité</Link>}>
        <p className="px-6 pt-4 text-[13px] text-gray-600">Les actualités en cours s&apos;affichent en haut de la page d&apos;accueil du public choisi. Une actualité « à la une » s&apos;ouvre en fenêtre.</p>
        <Suspense fallback={<p className="p-6">Chargement…</p>}><List /></Suspense>
      </Card>
    </>
  );
}
