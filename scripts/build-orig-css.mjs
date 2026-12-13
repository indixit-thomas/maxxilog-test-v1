// Construit src/styles/orig.css à partir des feuilles de style de l'appli d'origine.
// Usage : node scripts/build-orig-css.mjs <dossier public de l'appli d'origine>
// Toutes les règles sont préfixées par « .orig » pour ne s'appliquer qu'aux écrans repris à l'identique.
import fs from "node:fs";
import path from "node:path";
import postcss from "postcss";
import prefixer from "postcss-prefix-selector";

const src = process.argv[2];
const files = [
  "css/lib/bootstrap/dist/css/bootstrap.min.css",
  "css/lib/bootstrap-additions/dist/bootstrap-additions.min.css",
  "js/lib/jquery/plugins/integration/bootstrap/4/dataTables.bootstrap4.min.css",
  "lib/datatables/responsive.dataTables.min.css",
  "js/lib/jquery/summernote/dist/summernote-bs4.css",
  "css/theme/app.css",
  "css/custom.css",
  "css/app.css",
];
// Font Awesome 4.7 (paquet npm), dans la même couche pour que les règles d'origine (tailles d'icônes) s'appliquent.
const fa = fs.readFileSync("node_modules/font-awesome/css/font-awesome.css", "utf8")
  .replace(/@font-face\s*{[^}]*}/, `@font-face { font-family: 'FontAwesome'; font-style: normal; font-weight: normal;
  src: url('/fonts/fontawesome-webfont.woff2?v=4.7.0') format('woff2'), url('/fonts/fontawesome-webfont.woff?v=4.7.0') format('woff'); }`);
let css = fa + "\n" + files.map((f) => `/* ${path.basename(f)} */\n` + fs.readFileSync(path.join(src, f), "utf8")).join("\n");
css = css.replace(/^\s*[#*_][a-z-]+\s*:[^;{}]*;/gim, "").replace(/'Montserrat'/g, "var(--font-montserrat)").replace(/url\(\.\.\/images\//g, "url(/img/").replace(/url\(font\/summernote\./g, "url(/fonts/summernote.");
// Déclarations invalides de l'original (ex. « #padding », hack de mise en commentaire) : retirées.
const dropInvalid = { postcssPlugin: "drop-invalid", Declaration(d) { if (!/^(--|-?[a-z])/i.test(d.prop)) d.remove(); } };
const out = await postcss([
  dropInvalid,
  prefixer({
    prefix: ".orig",
    transform(prefix, selector) {
      const s = selector.replace(/^[\s\u00a0\ufeff\u200b]+|[\s\u00a0\ufeff\u200b]+$/g, "");
      if (/^(html|body|:root)$/.test(s)) return prefix;
      if (/^(html|body)[\s.#:>[]/.test(s)) return prefix + s.replace(/^(html|body)/, "");
      return `${prefix} ${s}`;
    },
  }),
]).process(css, { from: undefined });
// Tailwind (preflight) remet à zéro des styles que l'original attend du navigateur : on les rétablit.
const restore = `
:where(.orig) :where(ol) { list-style: decimal; padding-left: 40px; }
:where(.orig) :where(ul) { list-style: disc; padding-left: 40px; }
:where(.orig) :where(img, svg, video, canvas) { display: inline; max-width: none; }
:where(.orig) :where(button, input, select, textarea) { background-color: revert; color: revert; }
:where(.orig) :where(button, [role="button"]) { cursor: pointer; }
:where(.orig) :where(table) { border-color: revert; }
:where(.orig) :where(input, select, textarea) { border: revert; padding: revert; }
`;
fs.writeFileSync("src/styles/orig.css",
  "/* Généré par scripts/build-orig-css.mjs à partir des feuilles de style d'origine — ne pas modifier à la main. */\n@layer orig {\n" + restore + out.css + "\n}\n");
console.log("src/styles/orig.css", out.css.length);
