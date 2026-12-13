"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import { Alert } from "@/components/orig/Flash";
import { DataTable } from "@/components/DataTable";
import { RichText as Editor } from "@/components/RichText";
import { sendGroupMail, type GroupMailState } from "./actions";

type Member = { id: number; label: string; sort: string; stores: string };

/** Formulaire d'origine (group_mail/_form.html.twig) : sujet, contenu, liste des membres à cocher. */
export function GroupMailForm({ members }: { members: Member[] }) {
  const [state, action, pending] = useActionState<GroupMailState, FormData>(sendGroupMail, undefined);
  const [sel, setSel] = useState<(string | number)[]>([]);
  return (
    <form action={action} onSubmit={(e) => { if (sel.length && !confirm(`Envoyer ce mail à ${sel.length} adhérent(s) ?`)) e.preventDefault(); }}>
      {state?.error && <Alert key={state.at} kind="danger">{state.error}</Alert>}
      <div className="form-group row">
        <label className="col-sm-3 form-control-label" htmlFor="group_mail_subject">Sujet</label>
        <div className="col-sm-9"><input id="group_mail_subject" name="subject" required maxLength={200} className="form-control" /></div>
      </div>
      <div className="form-group row">
        <label className="col-sm-12 form-control-label">Contenu</label>
        <div className="col-sm-12"><Editor name="content" height={200} /></div>
      </div>
      <div className="form-group row">
        <label className="col-sm-12 form-control-label">Liste des membres</label>
        <div className="col-sm-12">
          <DataTable selectable onSelect={setSel} defaultSort={0}
            cols={[{ label: "Adhérent" }, { label: "Magasins" }]}
            rows={members.map((m) => ({ key: m.id, search: `${m.label} ${m.stores}`, sort: [m.sort, m.stores], cells: [m.label, m.stores] }))} />
        </div>
      </div>
      <input type="hidden" name="members" value={JSON.stringify(sel)} />
      <div className="footer-single">
        <Link href="/communication"><button className="btn dark-white p-x-md" type="button">Annuler</button></Link>
        <button type="submit" disabled={pending} className="btn danger p-x-md">{pending ? "Envoi en cours…" : "Envoyer"}</button>
      </div>
    </form>
  );
}
