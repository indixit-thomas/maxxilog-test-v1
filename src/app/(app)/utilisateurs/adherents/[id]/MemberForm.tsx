"use client";
import Link from "next/link";
import { useActionState } from "react";
import { saveMember, type MemberFormState } from "./actions";
import type { AdminMember } from "@/lib/admin-members";

const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="grid grid-cols-1 items-center gap-2 py-2 md:grid-cols-[450px_1fr]"><span className="text-[14px]">{label}</span><div>{children}</div></div>
);

export function MemberForm({ m, zones }: { m: AdminMember; zones: { id: number; name: string }[] }) {
  const [state, action, pending] = useActionState<MemberFormState, FormData>(saveMember.bind(null, m.id), undefined);
  // Après une erreur, le formulaire est recréé avec les valeurs saisies (sinon il reviendrait aux valeurs d'origine).
  const v = state?.values;
  return (
    <form key={state?.at ?? 0} action={action} className="px-4 py-4">
      <Row label="Nom"><input className="input w-full bg-gray-100" value={m.name} readOnly /></Row>
      <Row label="Prénoms"><input className="input w-full bg-gray-100" value={m.surnames} readOnly /></Row>
      <Row label="Identifiant utilisateur"><input className="input w-full bg-gray-100" value={m.code} readOnly /></Row>
      <Row label="Zone géographique">
        <select name="catalog_version_id" defaultValue={v ? v.catalog_version_id : m.catalog_version_id ?? ""} className="input w-full">
          <option value="">–</option>
          {zones.map((z) => <option key={z.id} value={z.id}>{z.name.charAt(0) + z.name.slice(1).toLowerCase()}</option>)}
        </select>
      </Row>
      <Row label=""><label className="flex items-center gap-2 text-[14px]"><input type="checkbox" name="accept_email" defaultChecked={v ? v.accept_email === "on" : m.accept_email} /> Accepte e-mail</label></Row>
      <Row label=""><label className="flex items-center gap-2 text-[14px]"><input type="checkbox" name="accept_sms" defaultChecked={v ? v.accept_sms === "on" : m.accept_sms} /> Accepte sms</label></Row>
      <Row label="E-mail"><input name="email" type="email" defaultValue={v ? v.email : m.email ?? ""} className="input w-full" /></Row>
      <Row label="Contacts suppléants">
        <textarea name="substitute" defaultValue={v ? v.substitute : m.substitute ?? ""} rows={2} className="input w-full" />
        <p className="mt-1 text-[12px] italic text-brand">Séparer les adresses e-mails par un retour à la ligne (touche Entrée)</p>
      </Row>
      {state?.error && <p className="mt-2 text-[14px] text-red">{state.error}</p>}
      <div className="mt-6 flex items-center justify-end gap-8 border-t border-gray-100 pt-6">
        <Link href="/utilisateurs/adherents" className="text-[14px]">Annuler</Link>
        <button className="rounded-full bg-red px-6 py-3 text-[14px] text-white disabled:opacity-60" disabled={pending}>{pending ? "Enregistrement…" : "Enregistrer"}</button>
      </div>
    </form>
  );
}
