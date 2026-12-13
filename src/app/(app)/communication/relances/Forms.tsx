"use client";
import Link from "next/link";
import { useActionState, useState, useTransition } from "react";
import { Alert } from "@/components/orig/Flash";
import { DataTable } from "@/components/DataTable";
import { manageAlerts, runRemindersNow, saveReminderSetting } from "@/lib/communication-actions";
import type { AlertRow } from "@/lib/alert-management";

type Opt = { id: number; name: string };
type Group = { title: string; options: { value: string; label: string }[] };

/** Filtre d'origine : Opération + Type d'alerte, ou Campagne + Type d'alerte. */
export function FilterForm({ ops, packs, opTypes, packTypes }: { ops: Opt[]; packs: Opt[]; opTypes: Group[]; packTypes: Group[] }) {
  const types = (groups: Group[]) => [<option key="" value="" />, ...groups.map((g) => (
    <optgroup key={g.title} label={g.title}>{g.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</optgroup>))];
  return (
    <form method="get" action="/communication/relances">
      <div className="form-group row">
        <label className="col-sm-3 form-control-label" htmlFor="am_op">Opération</label>
        <div className="col-sm-9"><select id="am_op" name="operation" className="form-control" defaultValue=""><option value="" />{ops.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select></div>
      </div>
      <div className="form-group row">
        <label className="col-sm-3 form-control-label" htmlFor="am_top">Type d&apos;alerte</label>
        <div className="col-sm-9"><select id="am_top" name="typeOperation" className="form-control" defaultValue="">{types(opTypes)}</select></div>
      </div>
      <hr />
      <div className="form-group row">
        <label className="col-sm-3 form-control-label" htmlFor="am_pack">Campagne</label>
        <div className="col-sm-9"><select id="am_pack" name="campagne" className="form-control" defaultValue="">{[<option key="" value="" />, ...packs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)]}</select></div>
      </div>
      <div className="form-group row">
        <label className="col-sm-3 form-control-label" htmlFor="am_tpack">Type d&apos;alerte</label>
        <div className="col-sm-9"><select id="am_tpack" name="type" className="form-control" defaultValue="">{types(packTypes)}</select></div>
      </div>
      <div className="modal-footer">
        <Link href="/communication/relances"><button className="btn dark-white p-x-md" type="button">Annuler</button></Link>
        <button type="submit" className="btn danger p-x-md">Valider</button>
      </div>
    </form>
  );
}

const CANAL: Record<number, string> = { 1: "E-mail", 2: "SMS", 3: "SMS + e-mail" };

/** Liste filtrée d'origine : Autoriser toutes / Supprimer toutes, puis une ligne par adhérent (supprimer, autoriser ou retirer). */
export function AlertList({ title, rows }: { title: string; rows: AlertRow[] }) {
  const [msg, setMsg] = useState<{ text: string; at: number }>();
  const [pending, start] = useTransition();
  const act = (ids: number[], action: "autoriser" | "retirer" | "supprimer") =>
    start(async () => setMsg({ text: await manageAlerts(ids, action), at: Date.now() }));
  const confirmed = (text: string, f: () => void) => () => { if (confirm(text)) f(); };
  return (
    <div className="padding">
      <div className="box">
        <div className="box-header row">
          <div className="col-md-6"><h2>{title}</h2></div>
          <div className="col-md-4 text-right">
            {rows.length > 0 && <button type="button" disabled={pending} className="btn success delete-header p-x-md"
              onClick={() => act(rows.filter((r) => !r.is_allowed).map((r) => Number(r.id)), "autoriser")}><span>Autoriser toutes les relances</span></button>}
          </div>
          <div className="col-md-2 text-right">
            {rows.length > 0 && <button type="button" disabled={pending} className="btn danger delete-header p-x-md"
              onClick={confirmed("Êtes-vous sûr de vouloir supprimer toutes les relances ?", () => act(rows.map((r) => Number(r.id)), "supprimer"))}>Supprimer toutes les relances</button>}
          </div>
        </div>
        <div className="flash">{msg && <Alert key={msg.at} kind="success">{msg.text}</Alert>}</div>
        <DataTable defaultSort={0}
          cols={[{ label: "Adhérent" }, { label: "Magasins" }, { label: "Envoi prévu" }, { label: "", sortable: false }, { label: "", sortable: false }]}
          rows={rows.map((r) => ({
            key: r.id,
            search: `${r.adherent} ${r.stores}`,
            sort: [r.sort, r.stores, r.date.split("/").reverse().join(""), "", ""],
            cells: [
              <>{r.adherent}{r.text_specific ? <><br /><small className="text-muted">« {r.text_specific} »</small></> : null}</>,
              r.stores,
              <>{r.date}<br /><small className="text-muted">{CANAL[Number(r.type_com)] ?? ""}{r.is_forced ? " · échec, nouvel essai prévu" : r.is_allowed ? " · autorisée" : ""}</small></>,
              <button key="d" type="button" className="fabutton" disabled={pending} title="Supprimer" aria-label="Supprimer"
                onClick={confirmed("Êtes-vous sûr de vouloir supprimer cette relance ?", () => act([Number(r.id)], "supprimer"))}><i className="fa fa-fw fa-trash text-lg text-warn" /></button>,
              r.is_allowed
                ? <button key="a" type="button" className="fabutton" disabled={pending} title="Retirer l'autorisation" aria-label="Retirer l'autorisation" onClick={() => act([Number(r.id)], "retirer")}><i className="fa fa-fw fa-minus text-lg text-danger" /></button>
                : <button key="a" type="button" className="fabutton" disabled={pending} title="Autoriser" aria-label="Autoriser" onClick={() => act([Number(r.id)], "autoriser")}><i className="fa fa-fw fa-check text-lg text-green" /></button>,
            ],
          }))} />
        <div className="modal-footer">
          <Link href="/communication/relances"><button className="btn dark-white p-x-md" type="button">Retour</button></Link>
        </div>
      </div>
    </div>
  );
}

export function SettingForm({ packId, enabled, days }: { packId: number; enabled: boolean; days: string }) {
  const [state, action, pending] = useActionState(saveReminderSetting, undefined);
  return (
    <form action={action}>
      {state?.error && <Alert key={state.at} kind="danger">{state.error}</Alert>}
      {state?.ok && <Alert key={state.at} kind="success">{state.ok}</Alert>}
      <input type="hidden" name="pack" value={packId} />
      <div className="form-group row">
        <label className="col-sm-3 form-control-label" />
        <div className="col-sm-9">
          <div className="form-check">
            <input type="checkbox" id={`actif_${packId}`} name="actif" className="form-check-input has-value" defaultChecked={enabled} />
            <label className="form-check-label" htmlFor={`actif_${packId}`}>Relances automatiques actives</label>
          </div>
        </div>
      </div>
      <div className="form-group row">
        <label className="col-sm-3 form-control-label" htmlFor={`jours_${packId}`}>Jours avant chaque date butoir</label>
        <div className="col-sm-6">
          <input id={`jours_${packId}`} name="jours" defaultValue={days} className="form-control" />
          <span className="help-block m-b-none">Outil d&apos;origine : 15, 10, 5</span>
        </div>
        <div className="col-sm-3 text-right"><button disabled={pending} className="btn danger p-x-md">{pending ? "…" : "Enregistrer"}</button></div>
      </div>
    </form>
  );
}

export function RunNow() {
  const [msg, setMsg] = useState<{ text: string; at: number }>();
  const [pending, start] = useTransition();
  return (
    <>
      {msg && <Alert key={msg.at} kind="success">{msg.text}</Alert>}
      <div className="modal-footer">
        <span className="text-muted">Sans risque de doublon : une relance envoyée est retirée de la file.</span>
        <button type="button" disabled={pending} className="btn danger p-x-md"
          onClick={() => { if (confirm("Préparer les relances à venir et envoyer maintenant les relances autorisées du jour ?")) start(async () => setMsg({ text: await runRemindersNow(), at: Date.now() })); }}>
          {pending ? "Traitement en cours…" : "Lancer maintenant le passage de 10 h / 17 h"}
        </button>
      </div>
    </>
  );
}
