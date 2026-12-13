// Nettoyage du HTML saisi dans l'éditeur : mise en forme de Summernote seulement (pas de script, pas d'attribut d'événement).
const ALLOWED = new Set(["p", "br", "b", "strong", "i", "em", "u", "ul", "ol", "li", "a", "span", "div", "font", "hr",
  "h1", "h2", "h3", "h4", "h5", "h6", "blockquote", "pre", "table", "thead", "tbody", "tr", "td", "th", "img"]);
const CSS_PROPS = new Set(["color", "background-color", "text-align", "font-family", "font-weight", "font-style", "text-decoration",
  "margin-left", "padding-left", "width", "max-width", "height"]);

const attr = (attrs: string, name: string) =>
  new RegExp(`${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, "i").exec(attrs)?.slice(2).find((v) => v !== undefined) ?? null;
const esc = (v: string) => v.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/** Ne garde que des propriétés de style de mise en forme, sans url() ni expression(). */
function cleanStyle(v: string | null) {
  if (!v) return "";
  const kept = v.split(";").map((d) => d.split(":")).filter(([k, val]) => k && val !== undefined && CSS_PROPS.has(k.trim().toLowerCase())
    && !/url\(|expression|javascript:|[<>]/i.test(val)).map(([k, ...rest]) => `${k.trim().toLowerCase()}: ${rest.join(":").trim()}`);
  return kept.length ? ` style="${esc(kept.join("; "))}"` : "";
}

export function sanitizeHtml(input: string): string {
  let s = input.replace(/<!--[\s\S]*?-->/g, "");
  s = s.replace(/<(script|style|iframe|object|embed|svg|math|template)[\s\S]*?<\/\1\s*>/gi, "");
  s = s.replace(/<\/?([a-zA-Z0-9]+)([^>]*)>/g, (m, tag: string, attrs: string) => {
    const t = tag.toLowerCase();
    if (!ALLOWED.has(t)) return "";
    if (m.startsWith("</")) return `</${t}>`;
    const style = cleanStyle(attr(attrs, "style"));
    if (t === "a") {
      const href = (attr(attrs, "href") ?? "").trim();
      return /^(https?:|mailto:)/i.test(href) ? `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer"${style}>` : `<a${style}>`;
    }
    if (t === "img") {
      const src = (attr(attrs, "src") ?? "").trim();
      return /^https?:/i.test(src) ? `<img src="${esc(src)}" alt="${esc(attr(attrs, "alt") ?? "")}"${style}>` : "";
    }
    if (t === "font") {
      const color = attr(attrs, "color"), face = attr(attrs, "face");
      return `<font${color && /^#?[\w]+$/.test(color) ? ` color="${esc(color)}"` : ""}${face && /^[\w\s,'-]+$/.test(face) ? ` face="${esc(face)}"` : ""}${style}>`;
    }
    if (t === "table") return `<table class="table table-bordered"${style}>`;
    if (t === "td" || t === "th") {
      const span = (n: string) => { const v = attr(attrs, n); return v && /^\d+$/.test(v) ? ` ${n}="${v}"` : ""; };
      return `<${t}${span("colspan")}${span("rowspan")}${style}>`;
    }
    return `<${t}${style}>`;
  });
  return s.trim();
}
