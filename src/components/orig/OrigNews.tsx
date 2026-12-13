import { currentNews } from "@/lib/news";
import { sanitizeHtml } from "@/lib/html";
import { OrigNewsModal } from "./OrigNewsModal";

/** Actualités en cours (news.html.twig). */
export async function OrigNews({ role }: { role: "ROLE_MEMBER" | "ROLE_ADMIN" }) {
  const { promoted, others } = await currentNews(role);
  return (
    <>
      {others.length > 0 && (
        <div className="row justify-content-md-center row-padding-1 row-news-100">
          <div className="col-10 slick">
            {others.map((n) => (
              <div key={n.id} className="col-12">
                <div className="box">
                  <div className="box-header news-title">
                    <div className="row">
                      <div className="col-10 align-content-center"><h3>{n.title}</h3></div>
                      <div className="col-2"><small>Message du :</small> <small>{n.created_at}</small></div>
                    </div>
                  </div>
                  <div className="box-body news-body"><div className="m-a-0" dangerouslySetInnerHTML={{ __html: sanitizeHtml(n.content) }} /></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      {promoted && <OrigNewsModal id={promoted.id} title={promoted.title} urgent={promoted.is_urgent} date={promoted.created_at} html={sanitizeHtml(promoted.content)} />}
    </>
  );
}
