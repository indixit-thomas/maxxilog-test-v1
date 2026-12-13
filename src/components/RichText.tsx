"use client";
import { useEffect, useRef, useState } from "react";

// Éditeur au rendu de Summernote 0.8 (barre d'outils par défaut, utilisée par l'original) ; le HTML est nettoyé côté serveur.
const STYLES: [string, React.ReactNode][] = [
  ["p", <p key="p">Normal</p>], ["blockquote", <blockquote key="q" className="blockquote">Blockquote</blockquote>], ["pre", <pre key="c">Code</pre>],
  ["h1", <h1 key="1">Header 1</h1>], ["h2", <h2 key="2">Header 2</h2>], ["h3", <h3 key="3">Header 3</h3>],
  ["h4", <h4 key="4">Header 4</h4>], ["h5", <h5 key="5">Header 5</h5>], ["h6", <h6 key="6">Header 6</h6>],
];
const FONTS = ["Arial", "Arial Black", "Comic Sans MS", "Courier New", "Helvetica Neue", "Helvetica", "Impact", "Lucida Grande", "Montserrat", "Tahoma", "Times New Roman", "Verdana"];
const PALETTE = [
  ["#000000", "#424242", "#636363", "#9C9C94", "#CEC6CE", "#EFEFEF", "#F7F7F7", "#FFFFFF"],
  ["#FF0000", "#FF9C00", "#FFFF00", "#00FF00", "#00FFFF", "#0000FF", "#9C00FF", "#FF00FF"],
  ["#F7C6CE", "#FFE7CE", "#FFEFC6", "#D6EFD6", "#CEDEE7", "#CEE7F7", "#D6D6E7", "#E7D6DE"],
  ["#E79C9C", "#FFC69C", "#FFE79C", "#B5D6A5", "#A5C6CE", "#9CC6EF", "#B5A5D6", "#D6A5BD"],
  ["#E76363", "#F7AD6B", "#FFD663", "#94BD7B", "#73A5AD", "#6BADDE", "#8C7BC6", "#C67BA5"],
  ["#CE0000", "#E79439", "#EFC631", "#6BA54A", "#4A7B8C", "#3984C6", "#634AA5", "#A54A7B"],
  ["#9C0000", "#B56308", "#BD9400", "#397B21", "#104A5A", "#085294", "#311873", "#731842"],
  ["#630000", "#7B3900", "#846300", "#295218", "#083139", "#003163", "#21104A", "#4A1031"],
];

type Menu = null | "style" | "font" | "color" | "para" | "table";

type BtnProps = { title: string; icon?: string; onClick: () => void; children?: React.ReactNode; className?: string; active?: boolean; disabled?: boolean };
function Btn({ title, icon, onClick, children, className = "", active, disabled }: BtnProps) {
  return (
    <button type="button" className={`note-btn btn btn-light btn-sm ${className}${active ? " active" : ""}`} tabIndex={-1} title={title} aria-label={title}
      disabled={disabled} onMouseDown={(e) => e.preventDefault()} onClick={onClick}>{icon && <i className={icon} />}{children}</button>
  );
}

function Drop({ title, icon, label, children, className = "", open, onToggle, disabled }: {
  title: string; icon?: string; label?: React.ReactNode; children: React.ReactNode; className?: string; open: boolean; onToggle: () => void; disabled?: boolean;
}) {
  return (
    <div className="note-btn-group btn-group">
      <Btn title={title} icon={icon} className="dropdown-toggle" onClick={onToggle} disabled={disabled}>{label}</Btn>
      <div className={`note-dropdown-menu dropdown-menu ${className}${open ? " show" : ""}`} role="list" aria-label={title}>{children}</div>
    </div>
  );
}

function Palette({ apply }: { apply: (c: string) => void }) {
  return (
    <div className="note-holder">
      <div className="note-color-palette">
        {PALETTE.map((row, i) => (
          <div key={i} className="note-color-row">
            {row.map((c) => <button key={c} type="button" className="note-color-btn" style={{ backgroundColor: c }} title={c} aria-label={c}
              onMouseDown={(e) => e.preventDefault()} onClick={() => apply(c)} />)}
          </div>
        ))}
      </div>
    </div>
  );
}

export function RichText({ name, defaultValue = "", height = 60 }: { name: string; defaultValue?: string; height?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const [html, setHtml] = useState(defaultValue);
  // Contenu injecté dans la zone éditable seulement à l'ouverture ou au retour du mode code (sinon le curseur sauterait).
  const [seed, setSeed] = useState(defaultValue);
  const [code, setCode] = useState(false);
  const [full, setFull] = useState(false);
  const [menu, setMenu] = useState<Menu>(null);
  const [grid, setGrid] = useState([1, 1]);
  const [back, setBack] = useState("#FFFF00");
  const [fore, setFore] = useState("#000000");

  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => { if (!root.current?.querySelector(".dropdown-menu.show")?.contains(e.target as Node)) setMenu(null); };
    const t = setTimeout(() => document.addEventListener("click", close), 0);
    return () => { clearTimeout(t); document.removeEventListener("click", close); };
  }, [menu]);

  const sync = () => setHtml(ref.current?.innerHTML ?? "");
  const cmd = (c: string, v?: string) => { ref.current?.focus(); document.execCommand(c, false, v); sync(); setMenu(null); };
  const insert = (h: string) => cmd("insertHTML", h);
  const toggleCode = () => { if (code) setSeed(html); setCode(!code); setMenu(null); };

  const off = (title: string) => code && !["Code View", "Full Screen", "Help"].includes(title);
  const toggle = (id: Exclude<Menu, null>) => setMenu(menu === id ? null : id);
  return (
    <div ref={root} className={`note-editor note-frame card${code ? " codeview" : ""}${full ? " fullscreen" : ""}`}>
      <div className="note-toolbar card-header" role="toolbar">
        <div className="note-btn-group btn-group note-style">
          <Drop open={menu === "style"} onToggle={() => toggle("style")} disabled={code} title="Style" icon="note-icon-magic" className="dropdown-style">
            {STYLES.map(([tag, el]) => <a key={tag} className="dropdown-item" href="#" role="listitem" onMouseDown={(e) => e.preventDefault()}
              onClick={(e) => { e.preventDefault(); cmd("formatBlock", tag); }}>{el}</a>)}
          </Drop>
        </div>
        <div className="note-btn-group btn-group note-font">
          <Btn disabled={off("Bold (CTRL+B)")} title="Bold (CTRL+B)" icon="note-icon-bold" className="note-btn-bold" onClick={() => cmd("bold")} />
          <Btn disabled={off("Underline (CTRL+U)")} title="Underline (CTRL+U)" icon="note-icon-underline" className="note-btn-underline" onClick={() => cmd("underline")} />
          <Btn disabled={off("Remove Font Style (CTRL+\)")} title="Remove Font Style (CTRL+\)" icon="note-icon-eraser" onClick={() => cmd("removeFormat")} />
        </div>
        <div className="note-btn-group btn-group note-fontname">
          <Drop open={menu === "font"} onToggle={() => toggle("font")} disabled={code} title="Font Family" label={<span className="note-current-fontname" style={{ fontFamily: "Montserrat" }}>Montserrat</span>} className="note-check dropdown-fontname">
            {FONTS.map((f) => <a key={f} className="dropdown-item" href="#" role="listitem" onMouseDown={(e) => e.preventDefault()}
              onClick={(e) => { e.preventDefault(); cmd("fontName", f); }}><i className="note-icon-menu-check" /> <span style={{ fontFamily: f }}>{f}</span></a>)}
          </Drop>
        </div>
        <div className="note-btn-group btn-group note-color">
          <div className="note-btn-group btn-group note-color note-color-all">
            <Btn disabled={off("Recent Color")} title="Recent Color" className="note-current-color-button" onClick={() => { cmd("styleWithCSS", "true"); cmd("hiliteColor", back); cmd("foreColor", fore); }}>
              <i className="note-icon-font note-recent-color" style={{ backgroundColor: back, color: fore }} />
            </Btn>
            <Btn disabled={off("More Color")} title="More Color" className="dropdown-toggle" onClick={() => toggle("color")} />
            <div className={`note-dropdown-menu dropdown-menu${menu === "color" ? " show" : ""}`} role="list">
              <div className="note-palette">
                <div className="note-palette-title">Background Color</div>
                <Palette apply={(c) => { setBack(c); cmd("styleWithCSS", "true"); cmd("hiliteColor", c); }} />
              </div>
              <div className="note-palette">
                <div className="note-palette-title">Text Color</div>
                <Palette apply={(c) => { setFore(c); cmd("styleWithCSS", "true"); cmd("foreColor", c); }} />
              </div>
            </div>
          </div>
        </div>
        <div className="note-btn-group btn-group note-para">
          <Btn disabled={off("Unordered list (CTRL+SHIFT+NUM7)")} title="Unordered list (CTRL+SHIFT+NUM7)" icon="note-icon-unorderedlist" onClick={() => cmd("insertUnorderedList")} />
          <Btn disabled={off("Ordered list (CTRL+SHIFT+NUM8)")} title="Ordered list (CTRL+SHIFT+NUM8)" icon="note-icon-orderedlist" onClick={() => cmd("insertOrderedList")} />
          <Drop open={menu === "para"} onToggle={() => toggle("para")} disabled={code} title="Paragraph" icon="note-icon-align-left">
            <div className="note-btn-group btn-group note-align">
              <Btn disabled={off("Align left (CTRL+SHIFT+L)")} title="Align left (CTRL+SHIFT+L)" icon="note-icon-align-left" onClick={() => cmd("justifyLeft")} />
              <Btn disabled={off("Align center (CTRL+SHIFT+E)")} title="Align center (CTRL+SHIFT+E)" icon="note-icon-align-center" onClick={() => cmd("justifyCenter")} />
              <Btn disabled={off("Align right (CTRL+SHIFT+R)")} title="Align right (CTRL+SHIFT+R)" icon="note-icon-align-right" onClick={() => cmd("justifyRight")} />
              <Btn disabled={off("Justify full (CTRL+SHIFT+J)")} title="Justify full (CTRL+SHIFT+J)" icon="note-icon-align-justify" onClick={() => cmd("justifyFull")} />
            </div>
            <div className="note-btn-group btn-group note-list">
              <Btn disabled={off("Outdent (CTRL+[)")} title="Outdent (CTRL+[)" icon="note-icon-align-outdent" onClick={() => cmd("outdent")} />
              <Btn disabled={off("Indent (CTRL+])")} title="Indent (CTRL+])" icon="note-icon-align-indent" onClick={() => cmd("indent")} />
            </div>
          </Drop>
        </div>
        <div className="note-btn-group btn-group note-table">
          <Drop open={menu === "table"} onToggle={() => toggle("table")} disabled={code} title="Table" icon="note-icon-table" className="note-table">
            <div className="note-dimension-picker">
              <div className="note-dimension-picker-mousecatcher" style={{ width: "10em", height: "10em" }}
                onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); const em = r.width / 10;
                  setGrid([Math.min(10, Math.ceil((e.clientX - r.left) / em) || 1), Math.min(10, Math.ceil((e.clientY - r.top) / em) || 1)]); }}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => insert(`<table class="table table-bordered"><tbody>${`<tr>${"<td><br></td>".repeat(grid[0])}</tr>`.repeat(grid[1])}</tbody></table><p><br></p>`)} />
              <div className="note-dimension-picker-highlighted" style={{ width: `${Math.max(grid[0], 1)}em`, height: `${Math.max(grid[1], 1)}em` }} />
              <div className="note-dimension-picker-unhighlighted" style={{ width: "5em", height: "5em" }} />
            </div>
            <div className="note-dimension-display">{grid[0]} x {grid[1]}</div>
          </Drop>
        </div>
        <div className="note-btn-group btn-group note-insert">
          <Btn disabled={off("Link (CTRL+K)")} title="Link (CTRL+K)" icon="note-icon-link" onClick={() => { const u = prompt("Adresse du lien (https://…)"); if (u) cmd("createLink", u); }} />
          <Btn disabled={off("Picture")} title="Picture" icon="note-icon-picture" onClick={() => { const u = prompt("Adresse de l'image (https://…)"); if (u) insert(`<img src="${u.replace(/"/g, "&quot;")}" style="max-width:100%">`); }} />
          <Btn disabled={off("Video")} title="Video" icon="note-icon-video" onClick={() => { const u = prompt("Adresse de la vidéo (https://…)"); if (u) cmd("createLink", u); }} />
        </div>
        <div className="note-btn-group btn-group note-view">
          <Btn disabled={off("Full Screen")} title="Full Screen" icon="note-icon-arrows-alt" active={full} onClick={() => setFull(!full)} />
          <Btn disabled={off("Code View")} title="Code View" icon="note-icon-code" active={code} onClick={toggleCode} />
          <Btn disabled={off("Help")} title="Help" icon="note-icon-question" onClick={() => alert("Raccourcis : Ctrl+B gras, Ctrl+U souligné, Ctrl+I italique, Ctrl+Z annuler, Ctrl+Y rétablir, Ctrl+K lien.")} />
        </div>
      </div>
      <div className="note-editing-area">
        {code
          ? <textarea className="note-codable" aria-multiline="true" value={html} onChange={(e) => setHtml(e.target.value)} style={{ display: "block", minHeight: height }} />
          : <div ref={ref} className="note-editable card-block" role="textbox" aria-multiline="true" contentEditable suppressContentEditableWarning
              style={{ minHeight: height }} dangerouslySetInnerHTML={{ __html: seed }} onInput={sync} onBlur={sync} />}
      </div>
      <output className="note-status-output" aria-live="polite" />
      <div className="note-statusbar" role="status">
        <div className="note-resizebar" aria-label="Resize"><div className="note-icon-bar" /><div className="note-icon-bar" /><div className="note-icon-bar" /></div>
      </div>
      <input type="hidden" name={name} value={html} />
    </div>
  );
}
