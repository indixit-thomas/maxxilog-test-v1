"use client";
import { useActionState, useState } from "react";
import { Alert } from "@/components/orig/Flash";
import { RichText as Editor } from "@/components/RichText";
import { sendBulk } from "@/lib/communication-actions";
import { Check } from "../ClientParts";

export type PackChoice = { id: number; name: string; open: boolean; counts: Record<"tous" | "17" | "18" | "19" | "20", number> };
const CIBLES = [
  { v: "tous", l: "Tous les adhérents de la campagne" },
  { v: "17", l: "Adhérents n'ayant pas encore commandé" },
  { v: "18", l: "Adhérents n'ayant pas défini leurs livraisons" },
  { v: "19", l: "Adhérents n'ayant pas défini leur facturation" },
  { v: "20", l: "Adhérents n'ayant pas validé leur devis transport" },
] as const;

/** Envoi aux adhérents d'une campagne : annonce ou relance (modèles d'origine), ou message libre. */
export function SendForm({ packs }: { packs: PackChoice[] }) {
  const [state, action, pending] = useActionState(sendBulk, undefined);
  const [packId, setPackId] = useState(String(packs.find((p) => p.open)?.id ?? packs[0]?.id ?? ""));
  const [cible, setCible] = useState<keyof PackChoice["counts"]>("tous");
  const [type, setType] = useState("annonce");
  const [sms, setSms] = useState("");
  const pack = packs.find((p) => String(p.id) === packId);
  const count = pack?.counts[cible] ?? 0;
  const row = (label: string, id: string, field: React.ReactNode) => (
    <div className="form-group row"><label className="col-sm-3 form-control-label" htmlFor={id}>{label}</label><div className="col-sm-9">{field}</div></div>
  );
  return (
    <form action={action} onSubmit={(e) => { if (!confirm(`Envoyer ce message à ${count} adhérent(s) ?`)) e.preventDefault(); }}>
      {state?.error && <Alert key={state.at} kind="danger">{state.error}</Alert>}
      {state?.ok && <Alert key={state.at} kind="success">{state.ok}</Alert>}
      {row("Campagne", "sb_pack", (
        <select id="sb_pack" name="pack" className="form-control" value={packId} onChange={(e) => setPackId(e.target.value)} required>
          {packs.map((p) => <option key={p.id} value={p.id}>{p.name}{p.open ? "" : " (terminée)"}</option>)}
        </select>))}
      {row("Destinataires", "sb_cible", (
        <select id="sb_cible" name="cible" className="form-control" value={cible} onChange={(e) => setCible(e.target.value as typeof cible)}>
          {CIBLES.map((c) => <option key={c.v} value={c.v}>{c.l} ({pack?.counts[c.v] ?? 0})</option>)}
        </select>))}
      {row("Message", "sb_type", (
        <select id="sb_type" name="type" className="form-control" value={type} onChange={(e) => setType(e.target.value)}>
          <option value="annonce">Annonce de la campagne (modèle)</option>
          <option value="relance">Relance de l&apos;étape choisie (modèle)</option>
          <option value="libre">Message libre</option>
        </select>))}
      {type === "relance" && cible === "tous" && <p className="text-warning">Pour une relance, choisissez des destinataires « n&apos;ayant pas… ».</p>}
      {type !== "libre" ? (
        <p className="text-muted">Le modèle de la plateforme d&apos;origine est utilisé, avec un lien de connexion directe personnel pour chaque adhérent. L&apos;e-mail est envoyé aux adhérents qui l&apos;acceptent, le SMS seulement à ceux qui n&apos;acceptent que les SMS.</p>
      ) : (
        <>
          {row("Objet", "sb_objet", <input id="sb_objet" name="objet" className="form-control" required maxLength={200} />)}
          <div className="form-group row"><label className="col-sm-12 form-control-label">Contenu</label><div className="col-sm-12"><Editor name="message" height={150} /></div></div>
          {row("", "lien", <Check name="lien" label="Ajouter un lien de connexion directe personnel" checked />)}
          {row("SMS (facultatif)", "sb_sms", (
            <>
              <textarea id="sb_sms" name="sms" className="form-control" rows={2} maxLength={300} value={sms} onChange={(e) => setSms(e.target.value)} />
              <span className="help-block m-b-none">Envoyé aux adhérents qui acceptent les SMS. {sms.length} caractères{sms.length > 160 ? ` (${Math.ceil(sms.length / 153)} SMS)` : ""}</span>
            </>))}
        </>
      )}
      <div className="modal-footer">
        <button type="submit" disabled={pending || !count} className="btn danger p-x-md">{pending ? "Envoi en cours…" : `Envoyer à ${count} adhérent(s)`}</button>
      </div>
    </form>
  );
}
