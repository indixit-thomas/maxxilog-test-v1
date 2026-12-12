/* Données de test : noms d'adhérents fictifs, structure calquée sur l'application d'origine. */
import { db, schema } from "../src/db";
import { sql } from "drizzle-orm";

const VILLES: [string, string, string][] = [
  ["BARJOUVILLE", "28630", "ZA LA TORCHE"], ["LA TESTE DE BUCH", "33260", "541 AVENUE DU PARC DES EXPOSITIONS"],
  ["LATTES", "34970", "ROUTE DE LA MER - CIAL LE SOLIS"], ["BIARS SUR CERE", "46130", "117 AVENUE DE LA REPUBLIQUE"],
  ["BELLEY", "01300", "ZAC DE L'OUSSON"], ["FAYET", "02100", "FORUM DE PICARDIE RD"], ["SAINT QUENTIN", "02100", "34 RUE D'ISLE"],
  ["SOISSONS", "02200", "ZAC DE L'ARCHER"], ["BARCELONNETTE", "04400", "31 RUE MANUEL"], ["DIGNE", "04000", "63 BOULEVARD GASSENDI"],
  ["MANOSQUE", "04100", "AVENUE DE LA LIBERATION"], ["PEIPIN", "04200", "ZA DU PLAN"], ["GAP", "05000", "ROUTE DE MARSEILLE"],
  ["ESPALION", "12500", "AVENUE DE ST COME"], ["QUEVERT", "22100", "ZC DE BELLE ETOILE"], ["DINAN", "22100", "RUE DE BREST"],
  ["CHAURAY", "79180", "ZONE COMMERCIALE"], ["CARPENTRAS", "84200", "AVENUE JEAN JAURES"], ["LES ANGLES", "30133", "CENTRE CIAL"],
  ["GEMBLOUX", "5030", "CHAUSSEE DE NAMUR"], ["SAINT PAUL LES DAX", "40990", "ZONE DU GRAND MAIL"], ["SALLANCHES", "74700", "ROUTE DU FAYET"],
  ["AMPHION", "74500", "RUE DU LAC"], ["MEXIMIEUX", "01800", "RUE DE GENEVE"], ["ANNECY", "74000", "AVENUE DE GENEVE"],
  ["BREST", "29200", "RUE DE SIAM"], ["CAEN", "14000", "RUE SAINT JEAN"], ["DIJON", "21000", "RUE DE LA LIBERTE"],
  ["LIMOGES", "87000", "AVENUE GARIBALDI"], ["NANCY", "54000", "RUE SAINT DIZIER"], ["NIORT", "79000", "RUE VICTOR HUGO"],
  ["PAU", "64000", "RUE SERVIEZ"], ["REIMS", "51100", "RUE DE VESLE"], ["ROANNE", "42300", "RUE CHARLES DE GAULLE"],
  ["SAINT DENIS", "97400", "RUE DE PARIS"], ["POINTE A PITRE", "97110", "RUE FREBAULT"], ["FORT DE FRANCE", "97200", "RUE VICTOR HUGO"],
  ["LIEGE", "4000", "RUE PONT D'AVROY"], ["NAMUR", "5000", "RUE DE FER"], ["TOURS", "37000", "RUE NATIONALE"],
];
const NOMS = ["MARTIN", "BERNARD", "DUBOIS", "THOMAS", "ROBERT", "RICHARD", "PETIT", "DURAND", "LEROY", "MOREAU", "SIMON", "LAURENT", "LEFEBVRE", "MICHEL", "GARCIA", "DAVID", "BERTRAND", "ROUX", "VINCENT", "FOURNIER", "MOREL", "GIRARD", "ANDRE", "LEFEVRE", "MERCIER", "DUPONT", "LAMBERT", "BONNET", "FRANCOIS", "MARTINEZ"];
const PRENOMS = ["JEAN", "MARIE", "PIERRE", "SOPHIE", "LUC", "ANNE", "PAUL", "CLAIRE", "MARC", "JULIE", "NICOLAS", "CHANTAL ET FREDERIC", "DAMIEN ET CHRISTINE", "YVES", "PATRICK"];
const SOC = ["ROYAUME DU JOUET", "PALAIS DU JOUET", "LUDO TECH", "REVE BLEU", "BIMBO", "PRODUJOUET", "JOUETS & CIE", "PLANETE JEUX", "LE COFFRE A JOUETS", "MAGIE DU JEU"];

let seed = 42;
const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
const digits = (n: number) => Array.from({ length: n }, () => Math.floor(rnd() * 10)).join("");
const zoneOf = (cp: string) => (cp.startsWith("974") ? "Réunion" : cp.startsWith("971") || cp.startsWith("972") ? "Guad/Mart" : cp.length === 4 ? "Belgique" : "Métropole");

async function main() {
  if (process.argv.includes("--if-empty")) {
    const { rows } = await db.execute<{ n: number }>(sql`select count(*)::int n from campagnes`);
    if (rows[0].n > 0) { console.log("Base déjà remplie, seed ignoré"); process.exit(0); }
  }
  await db.execute(sql`TRUNCATE commandes, operations, campagnes, adherent_societes, adherents, magasins, societes RESTART IDENTITY CASCADE`);

  // Sociétés + magasins
  const socs = [];
  for (let i = 0; i < 60; i++) {
    const [s] = await db.insert(schema.societes).values({ code: String(10341 + i), nom: i < SOC.length ? SOC[i] : `${pick(SOC)} ${i}`, siret: digits(14) }).returning();
    socs.push(s);
  }
  const mags = [];
  for (let i = 0; i < 120; i++) {
    const [ville, cp, adr] = VILLES[i % VILLES.length];
    const suffix = i >= VILLES.length ? ` ${Math.floor(i / VILLES.length) + 1}` : "";
    const [m] = await db.insert(schema.magasins).values({
      code: String(10548 + i), siret: digits(14), denomination: `JOUECLUB ${ville}${suffix}`, adresse: adr, codePostal: cp, ville,
      telephone: rnd() > 0.1 ? `0${1 + Math.floor(rnd() * 5)} ${digits(2)} ${digits(2)} ${digits(2)} ${digits(2)}` : null,
      societeId: socs[i % socs.length].id,
    }).returning();
    mags.push(m);
  }

  // Adhérents (fictifs)
  const adhs = [];
  for (let i = 0; i < 80; i++) {
    const nom = pick(NOMS);
    const s = socs[i % socs.length];
    const cp = mags.find((m) => m.societeId === s.id)?.codePostal ?? "75000";
    const [a] = await db.insert(schema.adherents).values({
      code: `adh_${10135 + i}`, civilite: pick(["Monsieur", "Madame", "Madame, Monsieur"]), nom, prenoms: pick(PRENOMS),
      email: `adherent${10135 + i}@exemple.test`, mobile: rnd() > 0.3 ? `06 ${digits(2)} ${digits(2)} ${digits(2)} ${digits(2)}` : null,
      telephone: `0${1 + Math.floor(rnd() * 5)} ${digits(2)} ${digits(2)} ${digits(2)} ${digits(2)}`,
      zone: zoneOf(cp), optinMail: rnd() > 0.1, optinSms: rnd() > 0.2, actif: rnd() > 0.35,
    }).returning();
    await db.insert(schema.adherentSocietes).values({ adherentId: a.id, societeId: s.id });
    if (i < 20 && socs[i + 60 - 1 - i * 2]) await db.insert(schema.adherentSocietes).values({ adherentId: a.id, societeId: socs[59 - i].id }).onConflictDoNothing();
    adhs.push(a);
  }

  // Campagnes & opérations
  const C = async (nom: string, slug: string, d: string, f: string, ops: Partial<typeof schema.operations.$inferInsert>[], clo?: string[]) => {
    const [c] = await db.insert(schema.campagnes).values({ nom, slug, dateDebut: d, dateFin: f,
      clotureCommande: clo?.[0], clotureLivraison: clo?.[1], clotureFacturation: clo?.[2], clotureDevis: clo?.[3] }).returning();
    const res = [];
    for (const o of ops) res.push((await db.insert(schema.operations).values({ campagneId: c.id, slug: o.slug!, nom: o.nom!, ...o }).returning())[0]);
    return res;
  };
  const [noel] = await C("2026 Campagne NOEL", "26NOEL", "2026-06-18", "2027-08-21",
    [{ slug: "26OPNOEL", nom: "2026 NOEL", couverture: "/img/cover-26noel.png", quantiteN1: 4027245 }],
    ["2026-12-28", "2026-12-28", "2026-12-28", "2027-01-18"]);
  const [chu3] = await C("2026 Campagne CHUTE de PRIX Octobre", "26CAMPCHU3", "2026-06-22", "2027-08-21",
    [{ slug: "26CHU3", nom: "2026 CHUTE de PRIX Octobre", couverture: "/img/cover-26chu3.png", quantiteN1: 812300 }],
    ["2027-01-05", "2027-01-05", "2027-01-05", "2027-01-20"]);
  await C("2026 Campagne RENTREE", "26RENTREE", "2026-06-05", "2027-07-03", [{ slug: "26RENTREE", nom: "2026 RENTREE", quantiteN1: 250000 }],
    ["2026-12-20", "2026-12-20", "2026-12-20", "2026-12-30"]);
  const termi: [string, string, string, string, [string, string][]][] = [
    ["2025 Campagne CARNAVAL", "25CAMPCAR", "2024-12-14", "2025-01-30", [["25CAR", "2025 CARNAVAL"]]],
    ["2025 Campagne Fête des Mères / LEGO", "25CAMPMERES", "2025-03-29", "2025-04-18", [["25LEGO", "2025 FETE MERES - LEGO"]]],
    ["2025 Campagne NOEL", "25CAMPNOEL", "2025-06-13", "2025-07-19", [["25OPNOEL", "2025 NOEL"]]],
    ["2025 Campagne PLEIN AIR", "25CAMPPLAIR", "2025-03-06", "2025-04-05", [["25PLAIR", "2025 PLEIN AIR"]]],
    ["2025 Campagne PRINTEMPS", "25CAMPPRINT", "2025-01-29", "2025-03-07", [["25PRINT", "2025 PRINTEMPS"], ["25FLYERPR", "2025 FLYER Printemps"]]],
    ["2025 Campagne STITCH", "25CAMPSTITCH", "2025-03-29", "2025-05-16", [["25STITCH", "2025 STITCH"]]],
    ["2026 Campagne CARNAVAL", "26CAMPCAR", "2025-11-25", "2026-01-12", [["26CAR", "2026 CARNAVAL"]]],
    ["2026 Campagne CHUTE des PRIX", "26CAMPCHU", "2025-11-25", "2026-01-12", [["26CHU", "2026 CHUTE DE PRIX"]]],
    ["2026 Campagne Chute des Prix Juillet", "26CAMPCHU2", "2026-05-05", "2026-06-06", [["26CHU2", "2026 CHUTE de PRIX JUILLET"]]],
    ["2026 Campagne DISNEY", "26CAMPDIS", "2026-03-08", "2026-04-07", [["26DIS", "2026 DISNEY"]]],
  ];
  for (const [n, s, d, f, ops] of termi) await C(n, s, d, f, ops.map(([slug, nom]) => ({ slug, nom })));
  const hors: [string, string, string, string, string, string, string][] = [
    ["2020 PLEIN AIR", "Catalogue PLEIN AIR 2020", "20PLAIR", "2020-03-01", "2020-03-01", "2020-03-01", "2020-03-01"],
    ["2021 Catalogue PRINTEMPS", "Catalogue Publicitaire PRINTEMPS 2021", "21PRINT", "2021-01-10", "2021-02-10", "2021-02-10", "2021-07-31"],
    ["2021 Catalogue Beaux Jours", "Opération Beaux Jours sur Papier Mat 100 % recyclé.", "21BJOURS", "2021-04-12", "2021-04-22", "2021-05-19", "2021-08-15"],
    ["2021 Catalogue KIDULTES", "Catalogue KIDULTES / Opération Centralisée", "21KID", "2021-07-02", "2021-09-18", "2021-10-26", "2021-11-30"],
    ["2021 CATALOGUE NOEL", "Catalogue Noël 2021 / Opération non centralisée", "21NOEL", "2021-06-30", "2021-08-02", "2021-08-18", "2021-11-15"],
    ["2022 Catalogue NOEL", "Catalogue NOEL 2022 / Opération Non Centralisée", "22NOEL", "2022-05-01", "2022-06-21", "2022-07-29", "2022-10-10"],
    ["2023 BONNES AFFAIRES", "Dépliant 8 pages BONNES AFFAIRES", "23BON", "2022-12-07", "2022-12-17", "2022-12-20", "2023-01-24"],
  ];
  for (const [nom, description, slug, a, b, c, d] of hors)
    await db.insert(schema.operations).values({ nom, description, slug, dateDebutValidite: a, dateLimiteCommande: b, dateLimiteLivraison: c, dateFinValidite: d });

  // Commandes pour les opérations en cours
  for (const op of [noel, chu3]) {
    let k = 0;
    for (const a of adhs) {
      const links = await db.select().from(schema.adherentSocietes).where(sql`adherent_id = ${a.id}`);
      for (const l of links) {
        for (const m of mags.filter((m) => m.societeId === l.societeId)) {
          const passe = k++ % 9 === 0;
          const version = a.zone === "Belgique" ? "BELGIQUE" : a.zone === "Réunion" ? "REUNION" : a.zone === "Guad/Mart" ? "GUAD/MART" : "METROPOLE";
          const q = passe ? Math.round(rnd() * 90 + 10) * 100 : 0;
          await db.insert(schema.commandes).values({
            operationId: op.id, adherentId: a.id, magasinId: m.id, version,
            qteMagasin: q, qteZonePrimaire: 0, qteZoneTotale: passe && rnd() > 0.5 ? Math.round(rnd() * 150 + 50) * 100 : 0,
            statut: passe ? "Ordres passés" : rnd() > 0.8 ? "En cours" : "Non commencé",
            livraisonOk: passe, facturationOk: passe, devisOk: passe,
          });
        }
      }
    }
  }
  const [{ n }] = (await db.execute(sql`select count(*)::int n from commandes`)).rows as { n: number }[];
  console.log(`Seed OK — ${mags.length} magasins, ${adhs.length} adhérents, ${n} commandes`);
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
