import { currentNews } from "@/lib/news";
import { sanitizeHtml } from "@/lib/html";
import { NewsModal } from "./NewsModal";

/** Actualités en cours en haut de l'accueil (comme l'original) : liste, plus la « une » en fenêtre. */
export async function NewsBlock({ role }: { role: "ROLE_MEMBER" | "ROLE_ADMIN" }) {
  const { promoted, others } = await currentNews(role);
  if (!promoted && !others.length) return null;
  return (
    <div className="mx-auto mb-10 max-w-[900px] space-y-4 text-left">
      {others.map((n) => (
        <article key={n.id} className={`border bg-white ${n.is_urgent ? "border-red" : "border-gray-200"}`}>
          <header className={`flex flex-wrap items-baseline justify-between gap-2 px-5 py-3 ${n.is_urgent ? "bg-red text-white" : "bg-[#eef2f9]"}`}>
            <h3 className="text-[18px] font-semibold">{n.title}</h3><small>Message du : {n.created_at}</small>
          </header>
          <div className="news-body px-5 py-4" dangerouslySetInnerHTML={{ __html: sanitizeHtml(n.content) }} />
        </article>
      ))}
      {promoted && <NewsModal id={promoted.id} title={promoted.title} urgent={promoted.is_urgent} date={promoted.created_at} html={sanitizeHtml(promoted.content)} />}
    </div>
  );
}
