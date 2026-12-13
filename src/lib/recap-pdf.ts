import "server-only";
import path from "node:path";
import PDFDocument from "pdfkit";
import { q } from "./jc";
import { getCompanies, getPoints, loadOrderContext } from "./commande";

// Récapitulatif de commande en PDF (A4 paysage, comme l'outil d'origine) :
// téléchargeable par l'adhérent et l'administrateur, et joint à l'e-mail « Récapitulatif Campagne ».

const BLUE = "#1f4e9c", GREY = "#666666", LINE = "#dddddd";
const TYPES: Record<number, string> = { 1: "Magasin", 2: "Zone primaire", 3: "Zone complémentaire" };
// Les polices standard du PDF ne connaissent pas l'espace insécable fine de fr-FR : on la remplace par une espace simple.
const sp = (s: string) => s.replace(/[  ]/g, " ");
const num = (n: number) => sp(n.toLocaleString("fr-FR"));
const eur = (n: number) => sp(n.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })) + " €";

export type RecapPdf = { buffer: Buffer; filename: string };

export async function buildRecapPdf(uid: number, slug: string): Promise<RecapPdf | null> {
  const c = await loadOrderContext(uid, slug);
  if (!c?.order) return null;
  const { pack, ops, stores, order, deliveries, billings, cadences } = c;
  const [u] = await q<{ name: string; surnames: string | null; code: string | null; civility: string | null; username: string | null }>(
    `select u.name, u.surnames, u.adherent_code code, c.short_label civility, u.username
       from jc."user" u left join jc.civility c on c.id = u.civility_id where u.id = $1`, [uid]);
  const storeIds = stores.map((s) => s.id);
  const [points, companies, reps] = await Promise.all([
    getPoints(storeIds), getCompanies(uid),
    q<{ id: number; label: string }>(
      `select r.id, concat_ws(' - ', t.name, r.name) label from jc.repiquages r left join jc.repiquage_types t on t.id = r.repiquage_type_id
        where r.id = any($1::bigint[])`, [order.lines.map((l) => l.repiquage_id).filter(Boolean)]),
  ]);
  const pointName = (id: number) => [...points.own, ...points.distributors].find((p) => p.id === id)?.name ?? `Point n° ${id}`;

  const doc = new PDFDocument({ size: "A4", layout: "landscape", margin: 36, info: { Title: `Récapitulatif ${pack.name}`, Author: "Maxxilog" } });
  const chunks: Buffer[] = [];
  doc.on("data", (b: Buffer) => chunks.push(b));
  const done = new Promise<Buffer>((ok) => doc.on("end", () => ok(Buffer.concat(chunks))));
  const left = doc.page.margins.left, width = doc.page.width - left - doc.page.margins.right;
  const bottom = () => doc.page.height - doc.page.margins.bottom;

  // En-tête
  try { doc.image(path.join(process.cwd(), "public/img/logo.png"), left, 30, { height: 40 }); } catch { /* logo facultatif */ }
  doc.font("Helvetica-Bold").fontSize(18).fillColor(BLUE).text(`Récapitulatif de la Campagne ${pack.name}`, left + 160, 34, { width: width - 160, align: "right" });
  doc.font("Helvetica").fontSize(10).fillColor("#222")
    .text([u?.civility, u?.name, u?.surnames].filter(Boolean).join(" ") + (u?.code ? ` — adhérent ${u.code}` : ""), { width: width - 160, align: "right" });
  if (order.updated_at) doc.fillColor(GREY).text(`Dernière modification : ${order.updated_at}`, { width: width - 160, align: "right" });
  doc.moveDown(1.5);

  const section = (title: string) => {
    if (doc.y > bottom() - 60) doc.addPage();
    doc.moveDown(0.6).font("Helvetica-Bold").fontSize(12).fillColor(BLUE).text(title, left, doc.y, { width });
    doc.moveDown(0.3).font("Helvetica").fontSize(9).fillColor("#222");
  };

  // Tableau : colonnes en proportion de la largeur
  const table = (cols: { label: string; w: number; right?: boolean }[], rows: string[][], bold: (i: number) => boolean = () => false) => {
    const xs: number[] = []; let x = left;
    for (const col of cols) { xs.push(x); x += col.w * width; }
    const row = (cells: string[], header = false, strong = false) => {
      const h = Math.max(...cells.map((t, i) => doc.font(header || strong ? "Helvetica-Bold" : "Helvetica").fontSize(9).heightOfString(t, { width: cols[i].w * width - 8 }))) + 8;
      if (doc.y + h > bottom()) { doc.addPage(); if (!header) row(cols.map((col) => col.label), true); }
      const y = doc.y;
      if (header) doc.rect(left, y, width, h).fill("#eef2f9");
      cells.forEach((t, i) => doc.font(header || strong ? "Helvetica-Bold" : "Helvetica").fillColor(header ? BLUE : "#222")
        .text(t, xs[i] + 4, y + 4, { width: cols[i].w * width - 8, align: cols[i].right ? "right" : "left" }));
      doc.moveTo(left, y + h).lineTo(left + width, y + h).lineWidth(0.5).strokeColor(LINE).stroke();
      doc.x = left; doc.y = y + h;
    };
    row(cols.map((col) => col.label), true);
    rows.forEach((r, i) => row(r, false, bold(i)));
  };

  if (order.no_order_all) {
    section("Commande");
    doc.text("L'adhérent a indiqué ne pas commander sur cette campagne.");
  } else {
    section("Commandes et repiquages");
    const lines = stores.flatMap((s) => ops.flatMap((o) => {
      const l = order.lines.find((x) => x.store_id === s.id && x.operation_id === o.id);
      if (!l) return [];
      const none = l.no_order || l.qs + l.qp + l.qo === 0;
      return [[s.name, o.name, none ? "Pas de commande" : reps.find((r) => r.id === l.repiquage_id)?.label ?? "–",
        none ? "" : num(l.qs), none || !l.qp ? "" : num(l.qp), none || !l.qo ? "" : num(l.qo), none ? "" : eur(l.price)]];
    }));
    table([{ label: "Magasin", w: 0.2 }, { label: "Opération", w: 0.2 }, { label: "Repiquage", w: 0.2 }, { label: "Qté magasin", w: 0.09, right: true },
      { label: "Zone primaire", w: 0.1, right: true }, { label: "Zone compl.", w: 0.09, right: true }, { label: "Montant HT", w: 0.12, right: true }], lines);

    const del = deliveries.filter((d) => d.quantity > 0);
    if (del.length) {
      section("Livraisons");
      table([{ label: "Magasin", w: 0.25 }, { label: "Opération", w: 0.22 }, { label: "Type", w: 0.15 }, { label: "Lieu de livraison", w: 0.26 }, { label: "Quantité", w: 0.12, right: true }],
        del.map((d) => {
          const l = order.lines.find((x) => x.opo_id === d.opo_id);
          return [stores.find((s) => s.id === l?.store_id)?.name ?? "", ops.find((o) => o.id === l?.operation_id)?.name ?? "", TYPES[d.type] ?? "Livraison", pointName(d.delivery_point_id), num(d.quantity)];
        }));
    }

    if (c.steps.has4) {
      section("Livraison cadencée");
      const rows = cadences.filter((x) => x.rows.length);
      if (order.cad_refuse) doc.text("Livraison cadencée refusée.");
      else if (!rows.length) doc.text("–");
      else {
        table([{ label: "Point de vente", w: 0.4 }, { label: "Semaine", w: 0.2, right: true }, { label: "Palettes", w: 0.2, right: true }, { label: "Montant HT", w: 0.2, right: true }],
          rows.flatMap((x) => x.rows.map((r) => [stores.find((s) => s.id === x.store_id)?.name ?? "", `Semaine ${r.week}`, num(r.quantity), eur(r.amount)])));
        if (order.cad_total > 0) doc.moveDown(0.3).font("Helvetica-Bold").text(`Devis transport : ${eur(order.cad_total)} HT (facturé directement par Maxxilog)`, left, doc.y, { width });
      }
    }

    if (c.steps.has5) {
      section("Options Carte Magique");
      doc.text(order.contact_required === null ? "–" : order.contact_required
        ? "Je souhaite être contacté par le Service Carte Magique." : "Je ne souhaite pas être contacté par le Service Carte Magique.", left, doc.y, { width });
    }

    section("Facturation");
    if (billings.length)
      table([{ label: "Société", w: 0.7 }, { label: "Montant HT", w: 0.3, right: true }],
        billings.map((b) => [companies.find((x) => x.id === b.company_id)?.name ?? `Société n° ${b.company_id}`, eur(b.amount)]));
    else doc.text("–");
  }

  // Budget
  if (doc.y > bottom() - 50) doc.addPage();
  doc.moveDown(1).font("Helvetica").fontSize(9).fillColor(GREY).text("Budget indicatif (hors taxe recyclage et transport)", left, doc.y, { width, align: "right" });
  doc.font("Helvetica-Bold").fontSize(16).fillColor("#222").text(`${eur(order.amount_repiquage + order.amount_options)} HT`, { width, align: "right" });
  doc.end();

  const who = (u?.username || u?.code || String(uid)).replace(/[^\w.-]+/g, "-");
  return { buffer: await done, filename: `recapitulatif-campagne-${pack.slug.replace(/\s+/g, "-")}-${who}.pdf` };
}
