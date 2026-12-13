"use client";
import { useEffect, useState } from "react";

/** Actualité « à la une » : fenêtre Bootstrap ouverte à l'arrivée, une fois par session du navigateur. */
export function OrigNewsModal({ id, title, urgent, date, html }: { id: number; title: string; urgent: boolean; date: string; html: string }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const key = `news-vue-${id}`;
    if (!sessionStorage.getItem(key)) { sessionStorage.setItem(key, "1"); setOpen(true); } // eslint-disable-line react-hooks/set-state-in-effect
  }, [id]);
  if (!open) return null;
  return (
    <>
      <div className="modal fade show" style={{ display: "block" }} role="dialog" aria-modal="true" aria-labelledby="news-title" onClick={() => setOpen(false)}>
        <div className="modal-dialog" role="document" onClick={(e) => e.stopPropagation()}>
          <div className={`modal-content p-a-sm ${urgent ? "news-background-red-color-white" : ""}`}>
            <div className="modal-header">
              <h5 className={`modal-title ${urgent ? "text-white" : "bleu"}`} id="news-title">{title}</h5>
              <button type="button" className="close" aria-label="Fermer" onClick={() => setOpen(false)}><span aria-hidden="true">&times;</span></button>
            </div>
            <div className="modal-body"><div dangerouslySetInnerHTML={{ __html: html }} /></div>
            <div className="modal-footer"><p className={`note ${urgent ? "text-white" : ""}`}>Message du : {date}</p></div>
          </div>
        </div>
      </div>
      <div className="modal-backdrop fade show" />
    </>
  );
}
