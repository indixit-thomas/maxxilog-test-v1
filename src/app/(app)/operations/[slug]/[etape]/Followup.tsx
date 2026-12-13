"use client";
import { useMemo, useState, useTransition } from "react";
import { FaEnvelope, FaMobileAlt, FaPhoneAlt, FaPencilAlt, FaChartBar, FaFilePdf, FaPaperPlane } from "react-icons/fa";
import { DataTable } from "@/components/DataTable";
import { startActAs } from "@/app/espace/actions";
import { applyGroupAction, sendRecapMail } from "./actions";

export type Row = {
  user_id: number; adherent: string; stores: string; email: string | null; phone: string | null; mobile: string | null; pack_slug: string;
  qs: number; qp: number; qo: number; amount: number; status: string; s1: string; s2: string; s3: string; s4: string; s5: string; contact: boolean | null; contact_at: string | null; done: boolean;
  deliveries: string[]; billings: string[]; cadences: string[]; cad_total: number; updated_at: string | null;
};

const n = (v: number) => v.toLocaleString("fr-FR");
const eur = (v: number) => v.toLocaleString("fr-FR", { style: "currency", currency: "EUR" });

/** Bouton qui ouvre l'espace de l'adhérent (vue admin) sur une page donnée. */
function ActAs({ uid, next, title, children }: { uid: number; next: string; title: string; children: React.ReactNode }) {
  return (
    <form action={startActAs} className="inline">
      <input type="hidden" name="jc_user_id" value={uid} /><input type="hidden" name="next" value={next} />
      <button title={title} className="text-brand hover:opacity-70">{children}</button>
    </form>
  );
}

const STATUTS = ["Non commencé", "En cours", "Ordres passés", "Refus"];

export function Step1({ rows, packId }: { rows: Row[]; packId: number }) {
  const [filtre, setFiltre] = useState("");
  const [action, setAction] = useState("");
  const [sel, setSel] = useState<(string | number)[]>([]);
  const [msg, setMsg] = useState<string>();
  const [texte, setTexte] = useState("");
  const [pending, start] = useTransition();
  const data = useMemo(() => (filtre ? rows.filter((r) => r.status === filtre) : rows), [rows, filtre]);
  return (
    <>
      <div className="flex flex-wrap gap-5 px-4 pt-2">
        <select className="input w-[420px] py-2 text-[15px]" value={filtre} onChange={(e) => setFiltre(e.target.value)} aria-label="Filtrer par statut">
          <option value="">Choisir un statut</option>{STATUTS.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select className="input w-[420px] py-2 text-[15px]" value={action} onChange={(e) => setAction(e.target.value)} aria-label="Action groupée">
          <option value="">Choisir une action</option>
          <option value="refus">Passer en « Refus » (pas de commande)</option>
          <option value="rouvrir">Rouvrir la commande (brouillon)</option>
          <optgroup label="Relances (à autoriser ensuite)">
            <option value="relance-2">Relance SMS</option>
            <option value="relance-1">Relance mail</option>
            <option value="relance-3">Relance SMS + mail</option>
          </optgroup>
          <optgroup label="Message immédiat">
            <option value="annonce">Renvoyer l&apos;annonce de la campagne</option>
          </optgroup>
        </select>
        <button disabled={!action || !sel.length || pending} className="rounded border border-brand px-4 text-[15px] text-brand disabled:opacity-50"
          onClick={() => {
            if (action === "annonce" && !confirm(`Envoyer l'annonce à ${sel.length} adhérent(s) ?`)) return;
            start(async () => { setMsg(await applyGroupAction(packId, sel.map(Number), action, texte.trim())); setSel([]); setTexte(""); });
          }}>
          {pending ? "Application…" : "Appliquer les actions groupées"}
        </button>
      </div>
      {action.startsWith("relance") && (
        <label className="mx-4 mt-3 block text-[14px]">Texte complémentaire (facultatif)
          <textarea className="input mt-1 w-full" rows={2} maxLength={500} value={texte} onChange={(e) => setTexte(e.target.value)} />
          <span className="text-[12px] text-gray-500">Chaque adhérent est relancé sur sa première étape non terminée (commande, livraison, facturation ou devis transport).</span>
        </label>
      )}
      {msg && <p role="status" className="mx-4 mt-3 whitespace-pre-line bg-green-50 p-3 text-[14px] text-green-800">{msg}</p>}
      <DataTable key={filtre} selectable onSelect={setSel} activeColor="brand" defaultSort={null}
        cols={[{ label: "Adhérent" }, { label: "Magasins" }, { label: "Quantités Magasin" }, { label: "Quantités Zone primaire" }, { label: "Quantités Zone complémentaire" },
          { label: "Montant" }, { label: "Statut" }, { label: "Relance", sortable: false }, { label: "Actions", sortable: false }]}
        rows={data.map((r) => ({
          key: r.user_id, search: `${r.adherent} ${r.stores} ${r.status}`,
          sort: [r.adherent, r.stores, r.qs, r.qp, r.qo, r.amount, r.status, "", ""],
          cells: [r.adherent, r.stores, `${n(r.qs)} ex`, `${n(r.qp)} ex`, `${n(r.qo)} ex`, eur(r.amount), r.status,
            <span key="r" className="flex flex-col items-center gap-2 text-[20px] text-[#222]">
              {r.email && <a href={`mailto:${r.email}`} title={r.email}><FaEnvelope /></a>}
              {r.mobile && <a href={`sms:${r.mobile}`} title={r.mobile}><FaMobileAlt className="text-[16px]" /></a>}
              {r.phone && <a href={`tel:${r.phone}`} title={r.phone}><FaPhoneAlt className="text-[17px]" /></a>}
            </span>,
            <span key="e" className="flex justify-center text-[20px]">
              <ActAs uid={r.user_id} next={`/espace/campagnes/${r.pack_slug}/etape-1`} title="Modifier la commande dans l'espace de l'adhérent"><FaPencilAlt /></ActAs>
            </span>],
        }))} />
    </>
  );
}

export function Step2({ rows }: { rows: Row[] }) {
  return (
    <DataTable defaultSort={null}
      cols={[{ label: "Adhérent" }, { label: "Magasins" }, { label: "Lieux de livraison" }, { label: "Statut" }, { label: "Actions", sortable: false }]}
      rows={rows.map((r) => ({
        key: r.user_id, search: `${r.adherent} ${r.stores} ${r.deliveries.join(" ")} ${r.s2}`, sort: [r.adherent, r.stores, "", r.s2, ""],
        cells: [r.adherent, r.stores,
          <ul key="d" className="space-y-1">{r.deliveries.map((d, i) => <li key={i}>{d}</li>)}</ul>, r.s2,
          <span key="e" className="flex justify-center text-[20px]"><ActAs uid={r.user_id} next={`/espace/campagnes/${r.pack_slug}/etape-2`} title="Modifier les livraisons"><FaPencilAlt /></ActAs></span>],
      }))} />
  );
}

export function Step3({ rows }: { rows: Row[] }) {
  return (
    <DataTable defaultSort={null}
      cols={[{ label: "Adhérent" }, { label: "Magasins" }, { label: "Montant" }, { label: "Répartition de la facturation" }, { label: "Statut" }, { label: "Actions", sortable: false }]}
      rows={rows.map((r) => ({
        key: r.user_id, search: `${r.adherent} ${r.stores} ${r.billings.join(" ")} ${r.s3}`, sort: [r.adherent, r.stores, r.amount, "", r.s3, ""],
        cells: [r.adherent, r.stores, eur(r.amount),
          <ul key="b" className="space-y-1">{r.billings.map((d, i) => <li key={i}>{d}</li>)}</ul>, r.s3,
          <span key="e" className="flex justify-center text-[20px]"><ActAs uid={r.user_id} next={`/espace/campagnes/${r.pack_slug}/etape-3`} title="Modifier la facturation"><FaPencilAlt /></ActAs></span>],
      }))} />
  );
}

export function Step4({ rows }: { rows: Row[] }) {
  return (
    <DataTable defaultSort={null}
      cols={[{ label: "Adhérent" }, { label: "Magasins" }, { label: "Livraisons cadencées" }, { label: "Devis transport" }, { label: "Statut" }, { label: "Actions", sortable: false }]}
      rows={rows.map((r) => ({
        key: r.user_id, search: `${r.adherent} ${r.stores} ${r.cadences.join(" ")} ${r.s4}`, sort: [r.adherent, r.stores, "", r.cad_total, r.s4, ""],
        cells: [r.adherent, r.stores, <ul key="c" className="space-y-1">{r.cadences.map((d, i) => <li key={i}>{d}</li>)}</ul>,
          r.cad_total ? eur(r.cad_total) : "–", r.s4,
          <span key="e" className="flex justify-center text-[20px]"><ActAs uid={r.user_id} next={`/espace/campagnes/${r.pack_slug}/etape-4`} title="Modifier la livraison cadencée"><FaPencilAlt /></ActAs></span>],
      }))} />
  );
}

export function Step5({ rows }: { rows: Row[] }) {
  const answer = (r: Row) => (r.contact === null ? "–" : r.contact ? "Oui" : "Non");
  return (
    <DataTable defaultSort={null}
      cols={[{ label: "Adhérent" }, { label: "Magasins" }, { label: "Contact souhaité" }, { label: "Réponse le" }, { label: "Statut" }, { label: "Actions", sortable: false }]}
      rows={rows.map((r) => ({
        key: r.user_id, search: `${r.adherent} ${r.stores} ${answer(r)} ${r.s5}`, sort: [r.adherent, r.stores, answer(r), r.contact_at ?? "", r.s5, ""],
        cells: [r.adherent, r.stores, <strong key="c" className={r.contact ? "text-teal" : ""}>{answer(r)}</strong>, r.contact_at ?? "–", r.s5,
          <span key="e" className="flex justify-center text-[20px]"><ActAs uid={r.user_id} next={`/espace/campagnes/${r.pack_slug}/etape-5`} title="Modifier le choix des options"><FaPencilAlt /></ActAs></span>],
      }))} />
  );
}

export function Step6({ rows }: { rows: Row[] }) {
  const badge = (s: string) => {
    const c = s === "Ordres passés" ? "bg-[#1cbb8c]" : s === "Brouillon" ? "bg-[#f5b800]" : s === "Pas de commande" ? "bg-gray-400" : "bg-[#e03a3a]";
    return <span className={`inline-block rounded px-2 py-1 text-[12px] font-semibold text-white ${c}`}>{s}</span>;
  };
  return (
    <DataTable defaultSort={null}
      cols={[{ label: "Adhérent" }, { label: "Magasins" }, { label: "Étape 1" }, { label: "Étape 2" }, { label: "Étape 3" }, { label: "Actions", sortable: false }]}
      rows={rows.map((r) => ({
        key: r.user_id, search: `${r.adherent} ${r.stores} ${r.s1} ${r.s2} ${r.s3}`, sort: [r.adherent, r.stores, r.s1, r.s2, r.s3, ""],
        cells: [r.adherent, r.stores, badge(r.s1), badge(r.s2), badge(r.s3),
          r.done ? <span key="a" className="flex justify-center gap-4 text-[20px]">
            <ActAs uid={r.user_id} next={`/espace/campagnes/${r.pack_slug}/recapitulatif`} title="Voir le récapitulatif"><FaChartBar /></ActAs>
            <a href={`/api/recapitulatif/${r.pack_slug}/${r.user_id}`} target="_blank" title="Récapitulatif PDF" className="text-brand hover:opacity-70"><FaFilePdf /></a>
            <SendRecap slug={r.pack_slug} uid={r.user_id} />
          </span> : ""],
      }))} />
  );
}

/** Envoi de l'e-mail récapitulatif (PDF joint) à l'adhérent. */
function SendRecap({ slug, uid }: { slug: string; uid: number }) {
  const [pending, start] = useTransition();
  return (
    <button type="button" title="Envoyer le récapitulatif PDF par e-mail" className="text-brand hover:opacity-70 disabled:opacity-40" disabled={pending}
      onClick={() => { if (confirm("Envoyer le récapitulatif (PDF joint) à cet adhérent ?")) start(async () => alert(await sendRecapMail(slug, uid))); }}>
      <FaPaperPlane />
    </button>
  );
}
