// Nettoyage du HTML saisi dans l'éditeur : on ne garde que la mise en forme simple.
const ALLOWED = new Set(["p", "br", "b", "strong", "i", "em", "u", "ul", "ol", "li", "a", "span", "div", "h3", "h4", "font"]);

export function sanitizeHtml(input: string): string {
  let s = input.replace(/<!--[\s\S]*?-->/g, "");
  s = s.replace(/<(script|style|iframe|object|embed|svg|math|template)[\s\S]*?<\/\1\s*>/gi, "");
  s = s.replace(/<\/?([a-zA-Z0-9]+)([^>]*)>/g, (m, tag: string, attrs: string) => {
    const t = tag.toLowerCase();
    if (!ALLOWED.has(t)) return "";
    if (m.startsWith("</")) return `</${t}>`;
    if (t === "a") {
      const href = /href\s*=\s*"([^"]*)"/i.exec(attrs)?.[1] ?? /href\s*=\s*'([^']*)'/i.exec(attrs)?.[1] ?? "";
      const safe = /^(https?:|mailto:)/i.test(href.trim()) ? href.replace(/"/g, "&quot;") : "";
      return safe ? `<a href="${safe}" target="_blank" rel="noopener noreferrer">` : "<a>";
    }
    return `<${t}>`;
  });
  return s.trim();
}
