"use client";
import Link from "next/link";
import { useActionState } from "react";
import { Alert } from "@/components/orig/Flash";
import { Audience } from "../ClientParts";
import { saveStrategy, type StrategyState } from "./actions";

type Init = { title: string; start_at: string; end_at: string; roles: string[]; image: string | null };

/** Formulaire d'origine (communication_strategy/_form.html.twig) : titre, dates, public, image avec aperçu en modification. */
export function StrategyForm({ id, init, audiences }: { id: number | null; init: Init; audiences: readonly { id: string; label: string }[] }) {
  const [state, action, pending] = useActionState<StrategyState, FormData>(saveStrategy.bind(null, id), undefined);
  return (
    <form action={action}>
      {state?.error && <Alert key={state.at} kind="danger">{state.error}</Alert>}
      <div className="form-group row">
        <label className="col-sm-3 form-control-label" htmlFor="cs_title">Titre</label>
        <div className="col-sm-9"><input id="cs_title" name="title" defaultValue={init.title} required maxLength={255} className="form-control" /></div>
      </div>
      <div className="form-group row">
        <label className="col-sm-3 form-control-label" htmlFor="cs_start">Date de début</label>
        <div className="col-sm-9"><input id="cs_start" type="date" name="start_at" defaultValue={init.start_at} required className="form-control" /></div>
      </div>
      <div className="form-group row">
        <label className="col-sm-3 form-control-label" htmlFor="cs_end">Date de fin</label>
        <div className="col-sm-9"><input id="cs_end" type="date" name="end_at" defaultValue={init.end_at} required className="form-control" /></div>
      </div>
      <div className="form-group row">
        <label className="col-sm-3 form-control-label">Public cible</label>
        <div className="col-sm-9"><Audience name="audience" options={audiences} checked={init.roles} /></div>
      </div>
      <div className="form-group row">
        <label className="col-sm-3 form-control-label" htmlFor="cs_image">Image</label>
        <div className="col-sm-3"><input id="cs_image" type="file" name="image" accept="image/jpeg,image/png,image/webp" required={!id} className="form-control" /></div>
        {init.image && (
          <div className="col-sm-6">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/visuels/${encodeURIComponent(init.image)}`} alt="Visuel actuel" className="img-responsive com-strat-width" style={{ maxWidth: "100%" }} />
          </div>
        )}
      </div>
      <div className="modal-footer">
        <Link href="/communication/strategie"><button className="btn dark-white p-x-md" type="button">Annuler</button></Link>
        <button type="submit" disabled={pending} className="btn danger p-x-md">{pending ? "Enregistrement…" : "Enregistrer"}</button>
      </div>
    </form>
  );
}
