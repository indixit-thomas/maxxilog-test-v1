import "server-only";
import { appUrl } from "./messaging";

// Modèles d'e-mails et de SMS, repris des messages de la plateforme d'origine.
export const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
export const frDate = (d: string | null | undefined) => (d ? d.slice(0, 10).split("-").reverse().join("/") : "");
const fmtInt = (n: number) => new Intl.NumberFormat("fr-FR").format(n);

const BLUE = "#1f4e9c";

export function layout(body: string, opts: { link?: { href: string; label: string } } = {}) {
  const year = new Date().getFullYear();
  const btn = opts.link
    ? `<p style="margin:28px 0;text-align:center"><a href="${esc(opts.link.href)}" style="background:${BLUE};color:#fff;text-decoration:none;padding:12px 22px;border-radius:4px;font-weight:bold;display:inline-block">${esc(opts.link.label)}</a></p>`
    : "";
  return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head>
<body style="margin:0;background:#f2f4f8;font-family:Arial,Helvetica,sans-serif;color:#222">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f2f4f8;padding:24px 0"><tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff">
<tr><td style="background:${BLUE};padding:18px 24px;text-align:center"><img src="${appUrl()}/img/logo.png" alt="JouéClub - plateforme de commande Maxxilog" height="48" style="height:48px;background:#fff;padding:4px 8px;border-radius:3px"></td></tr>
<tr><td style="padding:28px 32px;font-size:15px;line-height:1.55">${body}${btn}</td></tr>
<tr><td style="padding:18px 32px;border-top:1px solid #e5e7eb;font-size:12px;color:#666;line-height:1.5">
<p style="margin:0 0 8px">Mail envoyé depuis la plateforme de commandes © Maxxilog 2021-${year}</p>
<p style="margin:0 0 12px">Cet email vous est envoyé depuis la plateforme de commande Maxxilog pour le compte de JouéClub. Vous pouvez mettre à jour vos préférences de communication en vous rendant sur votre interface ou en nous contactant directement.</p>
<p style="margin:0"><strong>Maxxilog</strong><br>Commandes et logistique catalogues<br>support@maxxilog.fr · 06 20 833 833</p>
</td></tr></table></td></tr></table></body></html>`;
}

export type Person = { civility?: string | null; name?: string | null; surnames?: string | null };
export const hello = (p: Person) => {
  const civ = p.civility === "Mme" || p.civility === "Madame" ? "Madame" : p.civility ? "Monsieur" : "";
  return civ ? `Bonjour ${civ} ${p.name ?? ""}`.trim() : `Bonjour ${[p.surnames, p.name].filter(Boolean).join(" ")}`.trim();
};

// ------------------------------------------------------------ annonce de campagne
export function newCampaign(a: { pack: string; ops: string[]; deadline: string | null; link: string }) {
  const subject = `Nouvelle campagne : ${a.pack}`;
  const html = layout(`
<p>Chère Adhérente, cher Adhérent !</p>
<p>Nous avons le plaisir de vous annoncer la mise en ligne de votre nouvelle Campagne <strong>${esc(a.pack)}</strong>.</p>
<p>Cette Campagne est composée des opérations suivantes :</p>
<ul>${a.ops.map((o) => `<li><strong>${esc(o)}</strong></li>`).join("")}</ul>
<p>Vous pouvez saisir vos commandes pour l'ensemble de vos points de vente directement sur la plateforme de commandes Maxxilog à compter de ce jour${a.deadline ? ` et jusqu'au <strong>${frDate(a.deadline)}</strong>` : ""}.</p>`,
    { link: { href: a.link, label: "Lien de connexion directe pour passer votre commande" } });
  const sms = `JouéClub : la campagne ${a.pack} est en ligne${a.deadline ? `, commandes jusqu'au ${frDate(a.deadline)}` : ""}. Connectez-vous à la plateforme Maxxilog.`;
  return { subject, html, sms };
}

// ------------------------------------------------------------ confirmation de commande
export type ConfirmLine = { op: string; store: string; qs: number; qp: number; qo: number; repiquage: string | null; amount: number };
export function orderConfirmation(a: { person: Person; pack: string; modified: boolean; noOrder: boolean; lines: ConfirmLine[]; total: number; link: string }) {
  const subject = a.noOrder ? `${a.pack} / Confirmation d'annulation de votre commande`
    : a.modified ? `${a.pack} / Confirmation de modification de votre commande` : `${a.pack} / Confirmation de votre commande`;
  const qty = a.lines.reduce((s, l) => s + l.qs + l.qp + l.qo, 0);
  const money = (n: number) => n.toLocaleString("fr-FR", { style: "currency", currency: "EUR" });
  const rows = a.lines.map((l) => `<tr>
<td style="padding:6px;border-bottom:1px solid #eee">${esc(l.op)}<br><span style="color:#666;font-size:13px">${esc(l.store)}</span></td>
<td style="padding:6px;border-bottom:1px solid #eee;text-align:right">${fmtInt(l.qs + l.qp + l.qo)} ex.${l.repiquage ? `<br><span style="color:#666;font-size:13px">${esc(l.repiquage)}</span>` : ""}</td>
<td style="padding:6px;border-bottom:1px solid #eee;text-align:right">${money(l.amount)}</td></tr>`).join("");
  const html = layout(a.noOrder
    ? `<p>${esc(hello(a.person))},</p><p>Nous vous confirmons que vous ne commandez pas d'exemplaires sur la campagne <strong>${esc(a.pack)}</strong>.</p>
<p>Vous changez d'avis ? Vous pouvez encore commander depuis la plateforme tant que la campagne est ouverte.</p>`
    : `<p>${esc(hello(a.person))},</p>
<p>Nous vous confirmons la prise en compte de votre commande de <strong>${fmtInt(qty)} exemplaires</strong> ${esc(a.pack)}.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;margin:16px 0">
<tr style="background:#eef2f9"><th style="padding:6px;text-align:left">Opération / magasin</th><th style="padding:6px;text-align:right">Quantité</th><th style="padding:6px;text-align:right">Montant HT</th></tr>
${rows}
<tr><td colspan="2" style="padding:8px 6px;text-align:right;font-weight:bold">Budget indicatif</td><td style="padding:8px 6px;text-align:right;font-weight:bold">${money(a.total)}</td></tr></table>
<p>Vous pouvez retrouver le récapitulatif complet (livraisons, facturation) sur la plateforme.</p>`,
    { link: { href: a.link, label: "Voir mon récapitulatif" } });
  const sms = a.noOrder ? `JouéClub : nous avons bien noté que vous ne commandez pas sur la campagne ${a.pack}.`
    : `JouéClub : votre commande ${a.pack} (${fmtInt(qty)} ex.) est bien enregistrée. Merci !`;
  return { subject, html, sms };
}

// ------------------------------------------------------------ relances adhérent
export type ReminderStep = "commande" | "livraison" | "facturation";
const STEP_TXT: Record<ReminderStep, { title: string; ask: string; link: string; end: string }> = {
  commande: { title: "avant la fin des commandes de vos exemplaires", ask: "Il vous reste {n} pour passer votre commande !", link: "Lien de connexion directe pour passer votre commande", end: "fin des commandes" },
  livraison: { title: "avant la fin du choix de vos préférences de livraison", ask: "Il vous reste {n} pour définir vos préférences de livraison !", link: "Lien de connexion directe pour définir vos préférences de livraison", end: "fin du choix des livraisons" },
  facturation: { title: "avant la fin du choix de vos préférences de facturation", ask: "Il vous reste {n} pour définir vos préférences de facturation !", link: "Lien de connexion directe pour définir vos préférences de facturation", end: "fin du choix de la facturation" },
};
const days = (n: number) => (n <= 1 ? "1 jour" : `${n} jours`);
export function memberReminder(a: { person: Person; pack: string; step: ReminderStep; daysLeft: number; deadline: string; link: string; noOrderLink?: string }) {
  const t = STEP_TXT[a.step];
  const subject = `${a.pack} / [J-${a.daysLeft}] ${t.title}`;
  const html = layout(`<p>${esc(hello(a.person))},</p>
<p><strong>${t.ask.replace("{n}", days(a.daysLeft))}</strong></p>
<p>(${t.end} le ${frDate(a.deadline)})</p>
${a.step === "commande" && a.noOrderLink ? `<p style="font-size:14px">Vous ne souhaitez pas commander d'exemplaires ?<br><a href="${esc(a.noOrderLink)}">Cliquez ici pour nous le faire savoir et ne plus recevoir les alertes.</a></p>` : ""}`,
    { link: { href: a.link, label: t.link } });
  const sms = `JouéClub ${a.pack} : J-${a.daysLeft} ${t.title.replace(/^avant /, "avant ")} (le ${frDate(a.deadline)}). Connectez-vous à la plateforme Maxxilog.`;
  return { subject, html, sms };
}

// ------------------------------------------------------------ messages aux administrateurs
export const STEP_TYPE: Record<ReminderStep, string> = { commande: "Fin de commande", livraison: "Fin choix de livraison", facturation: "Fin choix de facturation" };
export function adminPlannedReminder(a: { pack: string; date: string; items: { step: ReminderStep; daysLeft: number; count: number }[] }) {
  const subject = `[${a.pack}] Une relance automatique est prévue le ${frDate(a.date)}`;
  const html = layout(a.items.map((i) =>
    `<p>Une relance automatique est prévue le ${frDate(a.date)} pour la campagne ${esc(a.pack)} (type ${STEP_TYPE[i.step]} J-${i.daysLeft}) : ${i.count} adhérent${i.count > 1 ? "s" : ""} concerné${i.count > 1 ? "s" : ""}.</p>`).join("")
    + `<p>Vous pouvez la désactiver depuis le menu Communication → Relances automatiques.</p>`,
    { link: { href: `${appUrl()}/communication/relances`, label: "Gérer les relances" } });
  return { subject, html };
}

export function adminLateList(a: { pack: string; step: "commande" | "livraison"; members: { name: string; code: string; email: string | null; phone: string | null }[] }) {
  const subject = a.step === "commande" ? `${a.pack} / Liste des adhérents n'ayant pas commandé - J-2`
    : `${a.pack} / Liste des adhérents n'ayant pas défini leurs préférences de livraison - J-2`;
  const html = layout(`<p>${a.step === "commande" ? "Voici la liste des adhérents n'ayant pas encore commandé" : "Voici la liste des adhérents n'ayant pas encore défini leurs préférences de livraison"} sur la campagne <strong>${esc(a.pack)}</strong> (${a.members.length}) :</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:13px">
<tr style="background:#eef2f9"><th style="padding:5px;text-align:left">Adhérent</th><th style="padding:5px;text-align:left">Code</th><th style="padding:5px;text-align:left">Contact</th></tr>
${a.members.map((m) => `<tr><td style="padding:5px;border-bottom:1px solid #eee">${esc(m.name)}</td><td style="padding:5px;border-bottom:1px solid #eee">${esc(m.code)}</td><td style="padding:5px;border-bottom:1px solid #eee">${esc([m.email, m.phone].filter(Boolean).join(" · "))}</td></tr>`).join("")}
</table>`);
  return { subject, html };
}

// ------------------------------------------------------------ compte
export function passwordReset(a: { person: Person; link: string; hours: number }) {
  return {
    subject: "JouéClub catalogues / Modification de votre mot de passe",
    html: layout(`<p>${esc(hello(a.person))},</p>
<p>Vous avez demandé à modifier votre mot de passe sur l'application de gestion des imprimés publicitaires JouéClub.</p>
<p>Ce lien est valable ${a.hours} heure${a.hours > 1 ? "s" : ""} et ne peut servir qu'une fois. Si vous n'êtes pas à l'origine de cette demande, ignorez ce message : votre mot de passe actuel reste valable.</p>`,
      { link: { href: a.link, label: "Choisir un nouveau mot de passe" } }),
  };
}

export function loginLinkMail(a: { person: Person; link: string; days: number }) {
  return {
    subject: "JouéClub catalogues / Votre lien de connexion",
    html: layout(`<p>${esc(hello(a.person))},</p>
<p>Voici votre lien de connexion directe à la plateforme de commandes Maxxilog. Il est valable ${a.days} jours.</p>`,
      { link: { href: a.link, label: "Me connecter" } }),
  };
}

export function freeMessage(a: { subject: string; bodyHtml: string; link?: string }) {
  return { subject: a.subject, html: layout(a.bodyHtml, a.link ? { link: { href: a.link, label: "Me connecter à la plateforme" } } : {}) };
}
