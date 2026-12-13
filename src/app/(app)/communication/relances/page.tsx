import { Suspense } from "react";
import Link from "next/link";
import { PageTitle } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { frDate } from "@/lib/mail-templates";
import { activePacks, calendar, getSettings, queueGroups } from "@/lib/relances";
import { OPERATION_TYPES, PACK_TYPES, filterChoices, filteredAlerts, parseType, scopeName, typeText } from "@/lib/alert-management";
import { ModeBanner } from "../parts";
import { AlertList, FilterForm, RunNow, SettingForm } from "./Forms";

type Search = Promise<{ operation?: string; typeOperation?: string; campagne?: string; type?: string }>;

/** Encadré d'origine : en-tête (titre), séparateur, contenu. */
function Box({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="padding">
      <div className="box">
        <div className="box-header row"><div className="col-md-6"><h2>{title}</h2></div><div className="col-md-6 text-right" /></div>
        <div className="padding"><div className="box-body">{children}</div></div>
      </div>
    </div>
  );
}

async function Filtered({ scope, id, type, days }: { scope: "op" | "pack"; id: number; type: number; days: number }) {
  const name = await scopeName(scope, id);
  if (!name) return <Box title="Filtrage des Relances"><p>Opération ou campagne introuvable.</p></Box>;
  const rows = await filteredAlerts(scope, id, type, days);
  return <AlertList title={`${name} | ${typeText(scope, type, days)}`} rows={rows} />;
}

async function Content({ searchParams }: { searchParams: Search }) {
  await requireAdmin();
  const sp = await searchParams;
  const opType = parseType(sp.typeOperation), packType = parseType(sp.type);
  if (/^\d+$/.test(sp.operation ?? "") && opType) return <Filtered scope="op" id={Number(sp.operation)} {...opType} />;
  if (/^\d+$/.test(sp.campagne ?? "") && packType) return <Filtered scope="pack" id={Number(sp.campagne)} {...packType} />;
  const { ops, packs } = await filterChoices();
  const missing = (sp.operation || sp.campagne) !== undefined && (sp.operation || sp.campagne || sp.type || sp.typeOperation);
  return (
    <>
      <Box title="Filtrage des Relances">
        {missing && <div className="alert alert-danger">Choisissez une opération ou une campagne, et le type d&apos;alerte correspondant.</div>}
        <FilterForm ops={ops} packs={packs} opTypes={OPERATION_TYPES} packTypes={PACK_TYPES} />
      </Box>
      <Suspense fallback={null}><Queue /></Suspense>
      <Box title="Fonctionnement des relances automatiques">
        <Suspense fallback={null}><ModeBanner /></Suspense>
        <p className="m-t">Les relances automatiques (J-15, J-10 et J-5 avant chaque date butoir : commande, livraisons, facturation, devis transport) sont <strong>préparées deux jours à l&apos;avance</strong> pour les adhérents qui n&apos;ont pas terminé l&apos;étape, et les administrateurs en sont avertis par e-mail. <strong>Elles ne partent que si vous les autorisez</strong> ci-dessus.</p>
        <p>Les relances autorisées partent le jour prévu, à 10 h et 17 h. Une relance devenue inutile (étape terminée entre-temps) n&apos;est pas envoyée. L&apos;annonce d&apos;une nouvelle campagne part automatiquement le jour de son ouverture. Canal : l&apos;e-mail pour les adhérents qui l&apos;acceptent (avec leurs suppléants en copie), sinon le SMS.</p>
        <RunNow />
      </Box>
      <Suspense fallback={null}><Settings /></Suspense>
      <Suspense fallback={null}><Calendar /></Suspense>
    </>
  );
}

/** Relances en attente, regroupées : un lien ouvre la liste filtrée correspondante. */
async function Queue() {
  const groups = await queueGroups();
  const merged = new Map<string, { pack_id: number; pack: string; type: number; days: number; dates: Set<string>; pending: number; allowed: number }>();
  for (const g of groups) {
    const k = `${g.pack_id}_${g.type_alert}_${g.nb_days}`;
    const m = merged.get(k) ?? { pack_id: g.pack_id, pack: g.pack, type: Number(g.type_alert), days: g.nb_days, dates: new Set(), pending: 0, allowed: 0 };
    m.dates.add(frDate(g.date)); m.pending += g.pending; m.allowed += g.allowed; merged.set(k, m);
  }
  return (
    <Box title="Relances en attente">
      {!merged.size ? <p className="text-muted">Aucune relance en file d&apos;attente. Les relances automatiques sont préparées deux jours avant leur date d&apos;envoi.</p> : (
        <table className="table table-striped b-t b-b">
          <thead><tr><th>Campagne</th><th>Type d&apos;alerte</th><th>Envoi prévu</th><th className="text-right">À autoriser</th><th className="text-right">Autorisées</th><th /></tr></thead>
          <tbody>
            {[...merged.values()].map((g) => (
              <tr key={`${g.pack_id}_${g.type}_${g.days}`}>
                <td>{g.pack}</td><td>{typeText("pack", g.type, g.days)}</td><td>{[...g.dates].join(", ")}</td>
                <td className="text-right">{g.pending}</td><td className="text-right">{g.allowed}</td>
                <td className="text-right"><Link href={`/communication/relances?campagne=${g.pack_id}&type=${g.type}_${g.days}`} title="Voir les relances"><i className="fa fa-fw fa-search text-muted text-lg" /></Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Box>
  );
}

async function Settings() {
  const packs = await activePacks();
  if (!packs.length) return null;
  const settings = await getSettings(packs.map((p) => p.id));
  return (
    <Box title="Réglages par campagne">
      {packs.map((p, i) => {
        const s = settings.find((x) => x.pack_id === p.id)!;
        return (
          <div key={p.id}>
            {i > 0 && <hr />}
            <p><strong>{p.name}</strong><br />
              <small className="text-muted">Fin des commandes : {frDate(p.order_deadline) || "—"} · Fin des livraisons : {frDate(p.delivery_deadline) || "—"} · Fin de la facturation : {frDate(p.billing_deadline) || "—"}
                {p.cadenced_deliveries_deadline ? ` · Fin du devis transport : ${frDate(p.cadenced_deliveries_deadline)}` : ""}</small></p>
            <SettingForm packId={p.id} enabled={s.enabled} days={s.days.join(", ")} />
          </div>
        );
      })}
    </Box>
  );
}

async function Calendar() {
  const rows = await calendar(45);
  return (
    <Box title="Calendrier des relances automatiques (45 prochains jours)">
      {!rows.length ? <p className="text-muted">Aucune relance automatique dans les 45 prochains jours.</p> : (
        <table className="table table-striped b-t b-b">
          <thead><tr><th>Date d&apos;envoi</th><th>Campagne</th><th>Type d&apos;alerte</th><th className="text-right">Adhérents en retard aujourd&apos;hui</th><th>État</th></tr></thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                <td>{frDate(r.date)}</td><td>{r.pack.name}</td><td>{typeText("pack", r.type, r.daysLeft)}</td><td className="text-right">{r.count}</td>
                <td>{r.enabled ? <span className="text-green">Prévue (préparée le {frDate(new Date(Date.parse(r.date) - 2 * 86400000).toISOString())})</span> : <span className="text-muted">Désactivée</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Box>
  );
}

export default function Page({ searchParams }: { searchParams: Search }) {
  return (
    <>
      <PageTitle>Gestion des relances</PageTitle>
      <Suspense fallback={<p className="p-a">Chargement…</p>}><Content searchParams={searchParams} /></Suspense>
    </>
  );
}
