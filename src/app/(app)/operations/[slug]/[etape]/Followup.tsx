"use client";
import { useMemo, useState, useTransition } from "react";
import { DataTable } from "@/components/DataTable";
import { Modal } from "@/components/orig/Modal";
import { startActAs } from "@/app/espace/actions";
import { applyGroupAction, sendRecapMail } from "./actions";

export type Row = {
  user_id: number; adherent: string; stores: string; email: string | null; sms: boolean; phone: string | null; mobile: string | null; pack_slug: string;
  has_order: boolean; lines: { store: string; op: string; qs: number; qp: number; qo: number }[]; updated_ts: string | null;
  status: string; s1: string; s2: string; s3: string; s4: string; s5: string; done: boolean;
};

const n = (v: number) => v.toLocaleString("fr-FR");
/** Libellés de statut de l'original (étape 1). */
const STATUT1: Record<string, string> = { "Non commencé": "En attente", "En cours": "Brouillon", "Ordres passés": "Ordres passés", Refus: "Refus" };

/** Lien qui ouvre l'espace de l'adhérent (vue admin) sur une page donnée. */
function ActAs({ uid, next, title, icon }: { uid: number; next: string; title: string; icon: string }) {
  return (
    <form action={startActAs} className="d-inline">
      <input type="hidden" name="jc_user_id" value={uid} /><input type="hidden" name="next" value={next} />
      <button type="submit" title={title} style={{ background: "none", border: 0, padding: 0, color: "inherit", cursor: "pointer" }}><i className={`fa ${icon} text-lg m-l`} /></button>
    </form>
  );
}

/** Icônes de la colonne « Relance » (e-mail, SMS, téléphone). */
function Relance({ r }: { r: Row }) {
  const tel = [r.phone && `Téléphone : ${r.phone}`, r.mobile && `Portable : ${r.mobile}`].filter(Boolean).join("\n");
  return (
    <>
      {r.email && <a href={`mailto:${r.email}`} title={r.email}><i className="fa fa-envelope text-lg m-l" /></a>}
      {r.sms && <i className="fa fa-mobile text-lg m-l" title={r.mobile ?? "SMS"} />}
      {tel && <i className="fa fa-phone text-lg m-l" title={tel} />}
    </>
  );
}

/** Ligne « actions groupées » de l'original : filtre de statut, action, bouton, et fenêtre « Texte complémentaire ». */
function GroupActions({ packId, sel, statuts, filtre, setFiltre, extra, onDone }: {
  packId: number; sel: number[]; statuts: string[]; filtre: string; setFiltre: (v: string) => void; extra?: boolean; onDone: () => void;
}) {
  const [action, setAction] = useState("");
  const [open, setOpen] = useState(false);
  const [texte, setTexte] = useState("");
  const [msg, setMsg] = useState<string>();
  const [pending, start] = useTransition();
  const run = () => start(async () => { setMsg(await applyGroupAction(packId, sel, action, texte.trim())); setOpen(false); setTexte(""); onDone(); });
  return (
    <>
      <div className="row relance-actions">
        <div className="m-b-sm col-12 col-md-4">
          <select className="form-control" value={filtre} onChange={(e) => setFiltre(e.target.value)} aria-label="Filtrer par statut">
            <option value="">Choisir un statut</option>{statuts.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div className="m-b-sm col-12 col-md-4">
          <select className="form-control" value={action} onChange={(e) => setAction(e.target.value)} aria-label="Action groupée">
            <option value="">Choisir une action</option>
            <option value="relance-2">Relance SMS</option>
            <option value="relance-1">Relance mail</option>
            <option value="relance-3">Relance SMS + mail</option>
            {extra && <>
              <option value="refus">Passer en « Refus » (pas de commande)</option>
              <option value="rouvrir">Rouvrir la commande (brouillon)</option>
              <option value="annonce">Renvoyer l&apos;annonce de la campagne</option>
            </>}
          </select>
        </div>
        <div className="m-b-sm col-12 col-md-4">
          <button type="button" className="btn btn-bleu-bordure" disabled={!action || !sel.length || pending}
            onClick={() => {
              if (action.startsWith("relance")) return setOpen(true);
              if (action === "annonce" && !confirm(`Envoyer l'annonce à ${sel.length} adhérent(s) ?`)) return;
              run();
            }}>{pending ? "Application…" : "Appliquer les actions groupées"}</button>
        </div>
      </div>
      {msg && <div className="alert alert-success" role="status" style={{ whiteSpace: "pre-line" }}>{msg}</div>}
      <Modal open={open} onClose={() => setOpen(false)} title="Texte complémentaire"
        footer={<button type="button" className="btn btn-bleu" disabled={pending} onClick={run}>{pending ? "Envoi…" : "Envoyer la relance"}</button>}>
        <textarea className="form-control" rows={10} maxLength={500} value={texte} onChange={(e) => setTexte(e.target.value)} aria-label="Texte complémentaire" />
        <small className="text-muted">Facultatif. Chaque adhérent est relancé sur sa première étape non terminée ; les relances sont à autoriser dans « Gestion des relances ».</small>
      </Modal>
    </>
  );
}

/** Tableau d'une étape : actions groupées + DataTable à cases à cocher, lignes filtrables par statut. */
function StepTable({ packId, rows, statusOf, statuts, extra, cols, line }: {
  packId?: number; rows: { r: Row; key: string; sub?: Row["lines"][number] }[]; statusOf: (r: Row) => string; statuts: string[]; extra?: boolean;
  cols: string[]; line: (x: { r: Row; sub?: Row["lines"][number] }) => { cells: React.ReactNode[]; sort: (string | number)[] };
}) {
  const [filtre, setFiltre] = useState("");
  const [sel, setSel] = useState<(string | number)[]>([]);
  const [gen, setGen] = useState(0);
  const data = useMemo(() => (filtre ? rows.filter((x) => statusOf(x.r) === filtre) : rows), [rows, filtre, statusOf]);
  const users = [...new Set(sel.map((k) => Number(String(k).split("-")[0])))];
  return (
    <div>
      {packId !== undefined && <GroupActions packId={packId} sel={users} statuts={statuts} filtre={filtre} setFiltre={setFiltre} extra={extra}
        onDone={() => { setSel([]); setGen((g) => g + 1); }} />}
      <DataTable key={`${filtre}-${gen}`} selectable={packId !== undefined} onSelect={setSel} defaultSort={null}
        cols={cols.map((label, i) => ({ label, sortable: i < cols.length - (cols[cols.length - 2] === "Relance" ? 2 : 1) }))}
        rows={data.map((x) => {
          const { cells, sort } = line(x);
          return { key: x.key, cells, sort, search: `${x.r.adherent} ${x.r.stores} ${x.sub?.op ?? ""} ${statusOf(x.r)}` };
        })} />
    </div>
  );
}

const byMember = (rows: Row[]) => recent(rows).map((r) => ({ r, key: `${r.user_id}` }));
const edit = (r: Row, step: string) => <ActAs uid={r.user_id} next={`/espace/campagnes/${r.pack_slug}/${step}`}
  title="Modifier dans l'espace de l'adhérent" icon={r.has_order ? "fa-pencil" : "fa-plus"} />;

/** Tri de l'original : dernière modification en premier. */
const recent = (rows: Row[]) => [...rows].sort((a, b) => (b.updated_ts ?? "").localeCompare(a.updated_ts ?? ""));

export function Step1({ rows, packId }: { rows: Row[]; packId: number }) {
  const lines = useMemo(() => recent(rows).flatMap((r) => r.lines.length
    ? r.lines.map((sub, i) => ({ r, sub, key: `${r.user_id}-${i}` }))
    : [{ r, key: `${r.user_id}-0` }]), [rows]);
  const st = (r: Row) => STATUT1[r.status];
  return (
    <StepTable packId={packId} rows={lines} statusOf={st} statuts={Object.values(STATUT1)} extra
      cols={["Adhérent", "Magasins", "Opération", "Quantités Magasin", "Quantités Zone primaire", "Quantités Zone totale", "Statut", "Relance", "Actions"]}
      line={({ r, sub }) => ({
        sort: [r.adherent, sub?.store ?? r.stores, sub?.op ?? "", sub?.qs ?? -1, sub?.qp ?? -1, sub?.qo ?? -1, st(r)],
        cells: [r.adherent, sub?.store ?? r.stores, sub?.op ?? "-", `${sub ? n(sub.qs) : "-"} ex`, `${sub ? n(sub.qp) : "-"} ex`, `${sub ? n(sub.qo) : "-"} ex`,
          st(r), <Relance key="r" r={r} />, edit(r, "etape-1")],
      })} />
  );
}

/** Étapes 2 à 5 : même tableau, statut de l'étape. */
function Simple({ rows, packId, step, field }: { rows: Row[]; packId: number; step: string; field: "s2" | "s3" | "s4" | "s5" }) {
  const st = (r: Row) => r[field];
  const withOp = field === "s2";
  return (
    <StepTable packId={packId} rows={byMember(rows)} statusOf={st} statuts={["En attente", "Brouillon", "Ordres passés", ...(field === "s4" ? ["Refusé"] : []), "Pas de commande"]}
      cols={["Adhérent", "Magasins", ...(withOp ? ["Opération"] : []), "Statut", "Relance", "Actions"]}
      line={({ r }) => ({
        sort: [r.adherent, r.stores, ...(withOp ? [[...new Set(r.lines.map((l) => l.op))].join(", ")] : []), st(r)],
        cells: [r.adherent, r.stores, ...(withOp ? [[...new Set(r.lines.map((l) => l.op))].join(", ") || "-"] : []), st(r), <Relance key="r" r={r} />, edit(r, step)],
      })} />
  );
}
export const Step2 = (p: { rows: Row[]; packId: number }) => <Simple {...p} step="etape-2" field="s2" />;
export const Step3 = (p: { rows: Row[]; packId: number }) => <Simple {...p} step="etape-3" field="s3" />;
export const Step4 = (p: { rows: Row[]; packId: number }) => <Simple {...p} step="etape-4" field="s4" />;
export const Step5 = (p: { rows: Row[]; packId: number }) => <Simple {...p} step="etape-5" field="s5" />;

export function Step6({ rows, has4, has5 }: { rows: Row[]; has4: boolean; has5: boolean }) {
  const st = (r: Row) => r.s1;
  const opt = (r: Row) => [...(has4 ? [r.s4] : []), ...(has5 ? [r.s5] : [])];
  return (
    <StepTable rows={rows.map((r) => ({ r, key: `${r.user_id}` }))} statusOf={st} statuts={[]}
      cols={["Adhérent", "Magasins", "Étape 1", "Étape 2", "Étape 3", ...(has4 ? ["Étape 4"] : []), ...(has5 ? ["Étape 5"] : []), "Actions"]}
      line={({ r }) => ({
        sort: [r.adherent.replace(/^\S+(, \S+)? /, ""), r.stores, r.s1, r.s2, r.s3, ...opt(r)],
        cells: [r.adherent, r.stores, r.s1, r.s2, r.s3, ...opt(r),
          r.done ? <span key="a" className="text-nowrap">
            <ActAs uid={r.user_id} next={`/espace/campagnes/${r.pack_slug}/recapitulatif`} title="Voir le récapitulatif" icon="fa-fw fa-line-chart" />
            <a href={`/api/recapitulatif/${r.pack_slug}/${r.user_id}`} target="_blank" title="Récapitulatif PDF"><i className="fa fa-fw fa-file-pdf-o text-lg m-l" /></a>
            <SendRecap slug={r.pack_slug} uid={r.user_id} />
          </span> : ""],
      })} />
  );
}

/** Envoi de l'e-mail récapitulatif (PDF joint) à l'adhérent. */
function SendRecap({ slug, uid }: { slug: string; uid: number }) {
  const [pending, start] = useTransition();
  return (
    <button type="button" title="Envoyer le récapitulatif PDF par e-mail" disabled={pending} style={{ background: "none", border: 0, padding: 0, color: "inherit", cursor: "pointer" }}
      onClick={() => { if (confirm("Envoyer le récapitulatif (PDF joint) à cet adhérent ?")) start(async () => alert(await sendRecapMail(slug, uid))); }}>
      <i className="fa fa-fw fa-envelope-o text-lg m-l" />
    </button>
  );
}
