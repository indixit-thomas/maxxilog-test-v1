"use client";
import Link from "next/link";
import { useActionState } from "react";
import { Alert } from "@/components/orig/Flash";
import { RichText as Editor } from "@/components/RichText";
import { Audience, Check } from "../ClientParts";
import { saveNews, type NewsState } from "./actions";

type Init = { title: string; content: string; start_at: string; end_at: string; roles: string[]; is_promoted: boolean; is_urgent: boolean };

/** Formulaire d'origine (news/_form.html.twig). */
export function NewsForm({ id, init, audiences }: { id: number | null; init: Init; audiences: readonly { id: string; label: string }[] }) {
  const [state, action, pending] = useActionState<NewsState, FormData>(saveNews.bind(null, id), undefined);
  return (
    <form action={action}>
      {state?.error && <Alert key={state.at} kind="danger">{state.error}</Alert>}
      <div className="form-group row">
        <label className="col-sm-3 form-control-label" htmlFor="news_title">Titre</label>
        <div className="col-sm-9"><input id="news_title" name="title" defaultValue={init.title} required maxLength={255} className="form-control" /></div>
      </div>
      <div className="form-group row">
        <label className="col-sm-3 form-control-label">Contenu</label>
        <div className="col-sm-9"><Editor name="content" defaultValue={init.content} height={60} /></div>
      </div>
      <div className="form-group row">
        <label className="col-sm-3 form-control-label" htmlFor="news_start">Date de début</label>
        <div className="col-sm-9"><input id="news_start" type="date" name="start_at" defaultValue={init.start_at} required className="form-control" /></div>
      </div>
      <div className="form-group row">
        <label className="col-sm-3 form-control-label" htmlFor="news_end">Date de fin</label>
        <div className="col-sm-9"><input id="news_end" type="date" name="end_at" defaultValue={init.end_at} required className="form-control" /></div>
      </div>
      <div className="form-group row">
        <label className="col-sm-3 form-control-label">Public cible</label>
        <div className="col-sm-9"><Audience name="audience" options={audiences} checked={init.roles} /></div>
      </div>
      <div className="form-group row">
        <label className="col-sm-3 form-control-label" />
        <div className="col-sm-9"><Check name="is_promoted" label="Mise en avant" checked={init.is_promoted} /></div>
      </div>
      <div className="form-group row">
        <label className="col-sm-3 form-control-label" />
        <div className="col-sm-9"><Check name="is_urgent" label="Urgent" checked={init.is_urgent} /></div>
      </div>
      <div className="modal-footer">
        <Link href="/communication/actualites"><button className="btn dark-white p-x-md" type="button">Annuler</button></Link>
        <button type="submit" disabled={pending} className="btn danger p-x-md">{pending ? "Enregistrement…" : "Enregistrer"}</button>
      </div>
    </form>
  );
}
