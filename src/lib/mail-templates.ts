import "server-only";
import { appUrl } from "./messaging";

// Modèles d'e-mails et de SMS, repris des messages de la plateforme d'origine.
const esc = (s: unknown) =>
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
const hello = (p: Person) => {
  const civ = p.civility === "Mme" || p.civility === "Madame" ? "Madame" : p.civility ? "Monsieur" : "";
  return civ ? `Bonjour ${civ} ${p.name ?? ""}`.trim() : `Bonjour ${[p.surnames, p.name].filter(Boolean).join(" ")}`.trim();
};

const CONTACT = "Si vous rencontrez une difficulté technique, n'hésitez pas à nous contacter par téléphone (06 20 833 833) ou par mail (support@maxxilog.fr).";
const opsList = (ops: string[]) => `<ul>${ops.map((o) => `<li><strong>${esc(o)}</strong></li>`).join("")}</ul>`;
const extra = (t?: string | null) => (t?.trim() ? `<p style="background:#fff7e0;padding:10px 12px;border-left:3px solid #f0b400">${esc(t.trim()).replace(/\n/g, "<br>")}</p>` : "");

// ------------------------------------------------------------ annonce de campagne
export function newCampaign(a: { pack: string; ops: string[]; deadline: string | null; link: string }) {
  const subject = `Nouvelle campagne : ${a.pack}`;
  const html = layout(`
<p>Chère Adhérente, cher Adhérent !</p>
<p>Nous avons le plaisir de vous annoncer la mise en ligne de votre nouvelle Campagne <strong>${esc(a.pack)}</strong>.</p>
<p>Cette Campagne est composée des opérations suivantes :</p>
${opsList(a.ops)}
<p>Vous pouvez saisir vos commandes pour l'ensemble de vos points de vente directement sur la plateforme de commandes Maxxilog à compter de ce jour${a.deadline ? ` et jusqu'au <strong>${frDate(a.deadline)}</strong>` : ""}.</p>`,
    { link: { href: a.link, label: "Lien de connexion directe pour passer votre commande" } });
  const sms = `Commande des ${a.pack} est désormais ouverte.\nPassez commande au plus vite sur votre appli ou directement sur votre mobile avec ce lien\n${a.link}`;
  return { subject, html, sms };
}

// ------------------------------------------------------------ récapitulatif de fin de commande
export type ConfirmLine = { op: string; store: string; qs: number; qp: number; qo: number; repiquage: string | null; amount: number };
export function orderRecap(a: { person: Person; pack: string; ops: string[]; lines: ConfirmLine[]; total: number; link: string }) {
  const money = (n: number) => n.toLocaleString("fr-FR", { style: "currency", currency: "EUR" });
  const rows = a.lines.map((l) => `<tr>
<td style="padding:6px;border-bottom:1px solid #eee">${esc(l.op)}<br><span style="color:#666;font-size:13px">${esc(l.store)}</span></td>
<td style="padding:6px;border-bottom:1px solid #eee;text-align:right">${fmtInt(l.qs + l.qp + l.qo)} ex.${l.repiquage ? `<br><span style="color:#666;font-size:13px">${esc(l.repiquage)}</span>` : ""}</td>
<td style="padding:6px;border-bottom:1px solid #eee;text-align:right">${money(l.amount)}</td></tr>`).join("");
  const html = layout(`<p>Cher(e) Adhérent(e),</p>
<p>Vous venez de terminer votre saisie de commande pour la prochaine Campagne <strong>${esc(a.pack)}</strong> et nous vous en remercions.</p>
<p>Pour rappel cette Campagne est composée des opérations suivantes :</p>
${opsList(a.ops)}
<p>Vous trouverez ci-dessous le récapitulatif de vos commandes ainsi que le budget qui s'y rapporte. Le récapitulatif complet est également joint à cet e-mail au format PDF.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;margin:16px 0">
<tr style="background:#eef2f9"><th style="padding:6px;text-align:left">Opération / magasin</th><th style="padding:6px;text-align:right">Quantité</th><th style="padding:6px;text-align:right">Montant HT</th></tr>
${rows}
<tr><td colspan="2" style="padding:8px 6px;text-align:right;font-weight:bold">Budget indicatif</td><td style="padding:8px 6px;text-align:right;font-weight:bold">${money(a.total)}</td></tr></table>
<p>Si vous constatez une anomalie ou si vous désirez effectuer une modification, n'hésitez pas à nous contacter par téléphone (06 20 833 833) ou par mail (support@maxxilog.fr).</p>`,
    { link: { href: a.link, label: "Voir mon récapitulatif complet (livraisons, facturation)" } });
  const sms = `Bonjour ${[a.person.name, a.person.surnames].filter(Boolean).join(" ")},\nVotre commande ${a.pack} est enregistrée. Merci !\nRécapitulatif : ${a.link}`;
  return { subject: `Récapitulatif Campagne ${a.pack}`, html, sms };
}

// ------------------------------------------------------------ relances adhérent (types d'alerte d'origine)
export type AlertType = 16 | 17 | 18 | 19 | 20;
export const ALERT_LABEL: Record<AlertType, string> = {
  16: "Nouvelle campagne", 17: "Fin de commande", 18: "Fin choix de livraison", 19: "Fin choix de facturation", 20: "Fin choix devis transport",
};
const REMIND: Record<Exclude<AlertType, 16>, { subject: string; body: (pack: string) => string; link: string }> = {
  17: { subject: "Relance Collecte des Quantités de catalogues", link: "Lien de connexion directe pour passer votre commande",
    body: (p) => `Il s'agit peut-être d'un oubli de votre part, mais nous n'avons toujours pas enregistré votre commande de catalogues publicitaires pour la prochaine Campagne <strong>${p}</strong>.` },
  18: { subject: "Relance Collecte des Adresses de livraison Catalogues", link: "Lien de connexion directe pour renseigner les adresses de livraison",
    body: (p) => `Votre commande de catalogues publicitaires pour la prochaine Campagne <strong>${p}</strong> n'est toujours pas finalisée. En effet, vous devez renseigner les adresses de livraison correspondantes à votre commande.` },
  19: { subject: "Relance Collecte des Préférences de Facturation catalogues", link: "Lien de connexion directe pour renseigner vos préférences de facturation",
    body: (p) => `Votre commande de catalogues publicitaires pour la prochaine Campagne <strong>${p}</strong> n'est toujours pas finalisée. En effet, vous devez renseigner vos préférences de facturation.` },
  20: { subject: "Relance Validation devis transport Catalogues", link: "Lien de connexion directe pour la validation du devis",
    body: (p) => `Vous avez demandé un devis pour bénéficier du service de livraison cadencée à l'occasion de la prochaine Campagne <strong>${p}</strong>. Or, sauf erreur de notre part, la validation du devis n'a pas été effectuée. Nous vous remercions de bien vouloir y procéder dans les plus brefs délais.` },
};
export function packReminder(a: { type: Exclude<AlertType, 16>; person: Person; pack: string; ops: string[]; daysLeft: number; link: string; text?: string | null }) {
  const t = REMIND[a.type];
  const html = layout(`<p>Cher(e) Adhérent(e),</p>
<p>${t.body(esc(a.pack))}</p>
<p>Pour rappel, cette Campagne est composée des opérations suivantes :</p>
${opsList(a.ops)}
${extra(a.text)}
<p>${CONTACT}</p>`, { link: { href: a.link, label: t.link } });
  const civ = [a.person.civility, a.person.name].filter(Boolean).join(" ");
  const smsBody: Record<Exclude<AlertType, 16>, string> = {
    17: `Rappel! Il ne vous reste plus que ${a.daysLeft} jours avant la clôture des commandes pour ${a.pack}.`,
    18: `Sauf erreur, nous n'avons pas reçu vos préférences de livraison pour ${a.pack}.\nNous vous invitons à définir rapidement vos choix pour la livraison des quantités commandées:`,
    19: `RAPPEL! Afin de finaliser la campagne ${a.pack}, nous vous invitons à nous communiquer le nombre d'exemplaires à facturer sur chacune de vos structures juridiques.`,
    20: `RAPPEL! Merci de valider votre devis de livraison cadencée pour la campagne ${a.pack}.`,
  };
  const sms = `Bonjour ${civ},\n${smsBody[a.type]}${a.text?.trim() ? `\n${a.text.trim()}` : ""}\n${a.link}`;
  return { subject: t.subject, html, sms };
}

// ------------------------------------------------------------ messages aux administrateurs
export function adminPlannedReminder(a: { pack: string; date: string; type: AlertType; daysLeft: number; count: number; link: string }) {
  const what = `Une relance automatique est prévue le ${frDate(a.date)} pour la campagne ${a.pack} (type ${ALERT_LABEL[a.type]} J-${a.daysLeft})`;
  return {
    subject: what,
    html: layout(`<p>${esc(what)} : ${a.count} adhérent${a.count > 1 ? "s" : ""} concerné${a.count > 1 ? "s" : ""}.</p>
<p>Elle ne partira que si vous l'autorisez dans le menu Communication → Gestion des relances.</p>`, { link: { href: a.link, label: "Gérer les relances" } }),
  };
}

export function adminLateList(a: { pack: string; type: 17 | 18; members: { code: string; name: string; surnames: string | null; phone: string | null; mobile: string | null }[] }) {
  const subject = a.type === 17 ? `${a.pack} / Liste des adhérents n'ayant pas commandé - J-2`
    : `${a.pack} / Liste des adhérents n'ayant pas défini leurs préférences de livraison - J-2`;
  const html = layout(`<p>Détail des adhérents à relancer par tel :</p>
<ul>${a.members.map((m) => `<li>${esc([m.code, m.name, m.surnames, m.phone, m.mobile].map((x) => x ?? "").join(" - "))}</li>`).join("")}</ul>`);
  return { subject, html };
}

// ------------------------------------------------------------ compte
/** Étape 5 : avis au Service Carte Magique (ConfirmContactPreferencePack / ConfirmEditContactPreferencePack d'origine). */
export function optionsContact(a: { pack: string; person: Person & { code: string | null }; wanted: boolean; edit: boolean }) {
  const who = `${a.person.civility ?? ""} ${a.person.name ?? ""} ${a.person.surnames ?? ""}`.replace(/\s+/g, " ").trim();
  const ask = a.edit ? `à ${a.wanted ? "" : "ne pas "}être contacté` : "à être contacté";
  return {
    subject: `${a.pack} : ${a.wanted ? "demande de contact" : "pas de contact"} pour les options Carte Magique`,
    html: layout(`<p>Bonjour,</p><p>L'adhérent suivant a demandé aujourd'hui ${ask} pour le choix des options de la campagne ${esc(a.pack)} :</p>
<p><strong>${esc(who)}</strong> (${esc(a.person.code ?? "")})</p>`),
  };
}

/** Premier accès d'un adhérent (CreatedAccount de l'outil d'origine), avec un lien pour choisir son mot de passe. */
export function accountCreated(a: { person: Person; login: string; link: string; loginUrl: string; days: number }) {
  return {
    subject: "Votre accès à la Plateforme Commande et Logistique Maxxilog",
    html: layout(`<p>${hello(a.person)},</p>
<p>Dans le cadre de la digitalisation des activités liées aux services Communication et Marketing de JouéClub, vous avez été déclaré(e) en tant que contact principal pour la gestion des catalogues de vos sociétés.</p>
<p>Votre compte sur la <strong>PLATEFORME COMMANDE et LOGISTIQUE MAXXILOG</strong> vient donc d'être créé.</p>
<p>- identifiant : <strong>${esc(a.login)}</strong><br>- mot de passe : à choisir vous-même grâce au bouton ci-dessous (lien valable ${a.days} jours, utilisable une seule fois).</p>
<p>Ensuite, connectez-vous à tout moment sur <a href="${esc(a.loginUrl)}">${esc(a.loginUrl)}</a>. Si le lien a expiré, utilisez « Mot de passe oublié » sur la page de connexion.</p>
<p>${CONTACT}</p>`, { link: { href: a.link, label: "Choisir mon mot de passe" } }),
  };
}

export function passwordReset(a: { person: Person; link: string; hours: number }) {
  return {
    subject: "JouéClub catalogues / Modification de votre mot de passe",
    html: layout(`<p>${esc(hello(a.person))},</p>
<p>Vous avez demandé à modifier votre mot de passe ! Cliquez sur le lien ci-après pour le personnaliser :</p>
<p style="font-size:13px;color:#666">Ce lien est valable ${a.hours} heure${a.hours > 1 ? "s" : ""} et ne peut servir qu'une fois. Si vous n'êtes pas à l'origine de cette demande, ignorez ce message.</p>`,
      { link: { href: a.link, label: "Modifier votre mot de passe" } }),
  };
}

export function freeMessage(a: { subject: string; bodyHtml: string; link?: string }) {
  return { subject: a.subject, html: layout(a.bodyHtml, a.link ? { link: { href: a.link, label: "Me connecter à la plateforme" } } : {}) };
}
