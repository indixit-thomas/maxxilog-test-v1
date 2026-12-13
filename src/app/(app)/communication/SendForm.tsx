"use client";
import { useActionState, useState } from "react";
import { RichText } from "@/components/RichText";
import { sendBulk } from "@/lib/communication-actions";

export type PackChoice = { id: number; name: string; open: boolean; counts: Record<"tous" | "17" | "18" | "19" | "20", number> };
const CIBLES = [
  { v: "tous", l: "Tous les adhérents de la campagne" },
  { v: "17", l: "Adhérents n'ayant pas encore commandé" },
  { v: "18", l: "Adhérents n'ayant pas défini leurs livraisons" },
  { v: "19", l: "Adhérents n'ayant pas défini leur facturation" },
  { v: "20", l: "Adhérents n'ayant pas validé leur devis transport" },
] as const;

export function SendForm({ packs }: { packs: PackChoice[] }) {
  const [state, action, pending] = useActionState(sendBulk, undefined);
  const [packId, setPackId] = useState(String(packs.find((p) => p.open)?.id ?? packs[0]?.id ?? ""));
  const [cible, setCible] = useState<keyof PackChoice["counts"]>("tous");
  const [type, setType] = useState("annonce");
  const [sms, setSms] = useState("");
  const pack = packs.find((p) => String(p.id) === packId);
  const count = pack?.counts[cible] ?? 0;
  return (
    <form action={action} className="space-y-5 p-5 text-[14px]"
      onSubmit={(e) => { if (!confirm(`Envoyer ce message à ${count} adhérent(s) ?`)) e.preventDefault(); }}>
      <div className="grid gap-5 md:grid-cols-3">
        <label className="block">Campagne
          <select name="pack" className="input mt-1 w-full" value={packId} onChange={(e) => setPackId(e.target.value)} required>
            {packs.map((p) => <option key={p.id} value={p.id}>{p.name}{p.open ? "" : " (terminée)"}</option>)}
          </select>
        </label>
        <label className="block">Destinataires
          <select name="cible" className="input mt-1 w-full" value={cible} onChange={(e) => setCible(e.target.value as typeof cible)}>
            {CIBLES.map((c) => <option key={c.v} value={c.v}>{c.l} ({pack?.counts[c.v] ?? 0})</option>)}
          </select>
        </label>
        <label className="block">Message
          <select name="type" className="input mt-1 w-full" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="annonce">Annonce de la campagne (modèle)</option>
            <option value="relance">Relance de l&apos;étape choisie (modèle)</option>
            <option value="libre">Message libre</option>
          </select>
        </label>
      </div>
      {type === "relance" && cible === "tous" && <p className="text-amber-700">Pour une relance, choisissez des destinataires « n&apos;ayant pas… ».</p>}
      {type !== "libre" ? (
        <p className="text-gray-600">Le modèle repris de la plateforme d&apos;origine est utilisé, avec un lien de connexion directe personnel pour chaque adhérent. Comme dans l&apos;outil d&apos;origine, l&apos;e-mail est envoyé aux adhérents qui l&apos;acceptent, et le SMS seulement à ceux qui n&apos;acceptent que les SMS.</p>
      ) : (
        <div className="space-y-4">
          <label className="block">Objet<input name="objet" className="input mt-1 w-full" required maxLength={200} /></label>
          <div><span className="block">Message</span><RichText name="message" /></div>
          <label className="flex items-center gap-2"><input type="checkbox" name="lien" defaultChecked /> Ajouter un lien de connexion directe personnel</label>
          <label className="block">SMS (facultatif, envoyé aux adhérents qui acceptent les SMS)
            <textarea name="sms" className="input mt-1 w-full" rows={2} maxLength={300} value={sms} onChange={(e) => setSms(e.target.value)} />
            <span className="text-[12px] text-gray-500">{sms.length} caractères{sms.length > 160 ? ` (${Math.ceil(sms.length / 153)} SMS)` : ""}</span>
          </label>
        </div>
      )}
      {state?.error && <p role="alert" className="text-red">{state.error}</p>}
      {state?.ok && <p role="status" className="bg-green-50 p-3 text-green-800">{state.ok}</p>}
      <button disabled={pending || !count} className="btn-solid disabled:opacity-60">{pending ? "Envoi en cours…" : `Envoyer à ${count} adhérent(s)`}</button>
    </form>
  );
}
