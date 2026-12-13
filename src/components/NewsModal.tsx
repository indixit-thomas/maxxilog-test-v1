"use client";
import { useEffect, useState } from "react";

/** Actualité « à la une » : fenêtre ouverte à l'arrivée, une fois par session du navigateur. */
export function NewsModal({ id, title, urgent, date, html }: { id: number; title: string; urgent: boolean; date: string; html: string }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const key = `news-vue-${id}`;
    if (!sessionStorage.getItem(key)) { sessionStorage.setItem(key, "1"); setOpen(true); } // eslint-disable-line react-hooks/set-state-in-effect
  }, [id]);
  if (!open) return null;
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="news-title" className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setOpen(false)}>
      <div className={`max-h-[85vh] w-full max-w-[640px] overflow-auto p-6 text-left shadow-xl ${urgent ? "bg-red text-white" : "bg-white"}`} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-4">
          <h2 id="news-title" className={`text-[20px] font-semibold ${urgent ? "" : "text-brand"}`}>{title}</h2>
          <button onClick={() => setOpen(false)} aria-label="Fermer" className="text-[26px] leading-none">×</button>
        </div>
        <div className="news-body mt-4" dangerouslySetInnerHTML={{ __html: html }} />
        <p className="mt-6 text-[12px] opacity-80">Message du : {date}</p>
      </div>
    </div>
  );
}
