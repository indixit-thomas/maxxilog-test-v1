"use client";
import { useRef, useState } from "react";
import { FaBold, FaItalic, FaUnderline, FaListUl, FaListOl, FaLink, FaEraser, FaCode } from "react-icons/fa";

/** Éditeur de texte simple (gras, italique, souligné, listes, lien) ; le HTML est nettoyé côté serveur. */
export function RichText({ name, defaultValue = "" }: { name: string; defaultValue?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [html, setHtml] = useState(defaultValue);
  const [source, setSource] = useState(false);
  // Contenu injecté dans la zone éditable uniquement à l'ouverture (sinon le curseur sauterait à chaque frappe)
  const [seed, setSeed] = useState(defaultValue);
  const cmd = (c: string, v?: string) => { ref.current?.focus(); document.execCommand(c, false, v); setHtml(ref.current?.innerHTML ?? ""); };
  const btn = "flex h-8 w-8 items-center justify-center rounded border border-gray-200 bg-white text-[13px] hover:bg-gray-100";
  return (
    <div className="border border-gray-200">
      <div className="flex flex-wrap gap-1 bg-gray-100 p-2">
        <button type="button" className={btn} title="Gras" onClick={() => cmd("bold")}><FaBold /></button>
        <button type="button" className={btn} title="Italique" onClick={() => cmd("italic")}><FaItalic /></button>
        <button type="button" className={btn} title="Souligné" onClick={() => cmd("underline")}><FaUnderline /></button>
        <button type="button" className={btn} title="Effacer la mise en forme" onClick={() => cmd("removeFormat")}><FaEraser /></button>
        <button type="button" className={btn} title="Liste à puces" onClick={() => cmd("insertUnorderedList")}><FaListUl /></button>
        <button type="button" className={btn} title="Liste numérotée" onClick={() => cmd("insertOrderedList")}><FaListOl /></button>
        <button type="button" className={btn} title="Lien" onClick={() => { const u = prompt("Adresse du lien (https://…)"); if (u) cmd("createLink", u); }}><FaLink /></button>
        <button type="button" className={btn} title="Code HTML" onClick={() => { if (source) setSeed(html); setSource((s) => !s); }}><FaCode /></button>
      </div>
      {source ? (
        <textarea className="block min-h-[90px] w-full p-3 font-mono text-[13px]" value={html} onChange={(e) => setHtml(e.target.value)} />
      ) : (
        <div ref={ref} contentEditable suppressContentEditableWarning className="min-h-[90px] p-3 text-[14px] outline-none"
          dangerouslySetInnerHTML={{ __html: seed }} onInput={(e) => setHtml((e.target as HTMLDivElement).innerHTML)} />
      )}
      <input type="hidden" name={name} value={html} />
    </div>
  );
}
