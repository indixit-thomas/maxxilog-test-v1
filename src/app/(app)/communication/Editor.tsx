"use client";
import { useRef, useState } from "react";

const BTN: React.CSSProperties = { background: "#fff", border: "1px solid #dae0e5", borderRadius: 3, padding: "3px 9px", margin: "0 0 4px", fontSize: 13, lineHeight: 1.5, color: "#333", cursor: "pointer" };
const TOOLS: { icon: string; title: string; cmd: string; group?: boolean }[] = [
  { icon: "fa-bold", title: "Gras", cmd: "bold" }, { icon: "fa-underline", title: "Souligné", cmd: "underline" }, { icon: "fa-italic", title: "Italique", cmd: "italic" },
  { icon: "fa-eraser", title: "Effacer la mise en forme", cmd: "removeFormat", group: true },
  { icon: "fa-list-ul", title: "Liste à puces", cmd: "insertUnorderedList" }, { icon: "fa-list-ol", title: "Liste numérotée", cmd: "insertOrderedList", group: true },
  { icon: "fa-link", title: "Lien", cmd: "createLink", group: true },
];

/** Éditeur de texte au rendu proche de Summernote (barre grise, boutons blancs) ; le HTML est nettoyé côté serveur. */
export function Editor({ name, defaultValue = "", height = 200 }: { name: string; defaultValue?: string; height?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [html, setHtml] = useState(defaultValue);
  const [source, setSource] = useState(false);
  // contenu injecté seulement à l'ouverture, sinon le curseur sauterait à chaque frappe
  const [seed, setSeed] = useState(defaultValue);
  const run = (cmd: string) => {
    ref.current?.focus();
    if (cmd === "createLink") { const u = prompt("Adresse du lien (https://…)"); if (!u) return; document.execCommand(cmd, false, u); }
    else document.execCommand(cmd, false);
    setHtml(ref.current?.innerHTML ?? "");
  };
  return (
    <div className="note-editor note-frame" style={{ border: "1px solid #e5e5e5" }}>
      <div className="note-toolbar" role="toolbar" style={{ background: "#f5f5f5", padding: "8px 8px 4px", borderBottom: "1px solid #e5e5e5" }}>
        {TOOLS.map((t) => (
          <button key={t.cmd} type="button" style={{ ...BTN, marginRight: t.group ? 8 : 0 }} title={t.title} aria-label={t.title} disabled={source} onClick={() => run(t.cmd)}>
            <i className={`fa ${t.icon}`} />
          </button>
        ))}
        <button type="button" style={{ ...BTN, background: source ? "#e6e6e6" : "#fff" }} title="Code HTML" aria-label="Code HTML" onClick={() => { if (source) setSeed(html); setSource((s) => !s); }}>
          <i className="fa fa-code" />
        </button>
      </div>
      {source
        ? <textarea className="form-control" style={{ border: 0, minHeight: height, fontFamily: "monospace", fontSize: 13 }} value={html} onChange={(e) => setHtml(e.target.value)} />
        : <div ref={ref} className="note-editable" contentEditable suppressContentEditableWarning style={{ minHeight: height, padding: 10, outline: "none" }}
            dangerouslySetInnerHTML={{ __html: seed }} onInput={(e) => setHtml((e.target as HTMLDivElement).innerHTML)} />}
      <input type="hidden" name={name} value={html} />
    </div>
  );
}
