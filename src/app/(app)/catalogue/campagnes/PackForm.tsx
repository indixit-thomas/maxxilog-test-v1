"use client";
import Link from "next/link";
import { useActionState } from "react";
import { RichText } from "@/components/RichText";
import { Alert } from "@/components/orig/Flash";
import { savePack, type PackFormState } from "./actions";
import type { PackRow } from "@/lib/admin-packs";

// Dates butoir, libellés et infobulles d'origine (pack_admin/_form_step1.html.twig).
const DATES: [keyof PackRow, string, string, boolean][] = [
  ["validity_start_date", "Date d'Ouverture de la campagne", "Date à partir de laquelle la collecte des données est activée", true],
  ["order_deadline", "Date Butoir de Collecte des Commandes (Fin ÉTAPE 1)", "Date OFFICIELLE ultime de Collecte ÉTAPE 1", true],
  ["delivery_deadline", "Date Butoir Collecte des livraisons (Fin ÉTAPE 2)", "Date OFFICIELLE ultime de Collecte ÉTAPE 2", false],
  ["billing_deadline", "Date Butoir Collecte des préférence de facturation (Fin ÉTAPE 3)", "Date OFFICIELLE ultime de Collecte ÉTAPE 3", false],
  ["cadenced_deliveries_deadline", "Date Butoir Collecte des livraisons cadencée (Fin ÉTAPE 4)", "Date OFFICIELLE ultime de Collecte ÉTAPE 4", false],
  ["options_deadline", "Date Butoir Collecte des options marketing (Fin ÉTAPE 5)", "Date OFFICIELLE ultime de Collecte ÉTAPE 5", false],
  ["validity_end_date", "Date de Clôture de la campagne", "Date de Clôture de collecte des données et archivage de la campagne", true],
];

function Box({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="box">
      <div className="box-header"><h3>{title}</h3></div>
      <div className="box-divider m-a-0" />
      <div className="box-body p-v-md"><div className="row row-sm">{children}</div></div>
    </div>
  );
}

const Row = ({ id, label, children }: { id?: string; label: React.ReactNode; children: React.ReactNode }) => (
  <div className="form-group row">
    <label className="col-sm-3 form-control-label">{id ? <label htmlFor={id} className="required">{label}</label> : <legend className="col-form-label required">{label}</legend>}</label>
    <div className="col-sm-9">{children}</div>
  </div>
);

export function PackForm({ pack, today }: { pack: PackRow | null; today: string }) {
  const [state, action, pending] = useActionState<PackFormState, FormData>(savePack.bind(null, pack?.id ?? null), undefined);
  const v = (k: keyof PackRow) => state?.values?.[k] ?? (pack?.[k] as string | null) ?? "";
  return (
    <div className="padding">
      <div className="box">
        <div className="padding">
          <form action={action} name="pack">
            {state?.error && <Alert key={state.error} kind="danger">{state.error}</Alert>}
            <Box title="INFORMATIONS PACK">
              <div className="col-12">
                <Row id="pack_name" label="Nom de la campagne"><input type="text" id="pack_name" name="name" required className="form-control" defaultValue={v("name")} /></Row>
                <Row id="pack_slug" label="Slug de la campagne"><input type="text" id="pack_slug" name="slug" required className="form-control" defaultValue={v("slug")} /></Row>
                <Row label="Type de campagne">
                  <div id="pack_operationCategory">
                    {["a", "b", "c", "d"].map((t, i) => (
                      <div key={t} className="form-check form-check-inline">
                        <input type="radio" id={`pack_operationCategory_${i}`} name="operation_category" required className="form-check-input has-value" value={t} defaultChecked={v("operation_category") === t} />{" "}
                        <label className="form-check-label required radio-inline" htmlFor={`pack_operationCategory_${i}`}>Type {t.toUpperCase()}</label>
                      </div>
                    ))}
                  </div>
                </Row>
                <Row label="Description de la campagne"><RichText name="description" defaultValue={v("description")} /></Row>
                <Row label="Description de l'étape 1"><RichText name="description_step1" defaultValue={v("description_step1")} /></Row>
              </div>
            </Box>
            <Box title="INFORMATIONS DATES BUTOIR">
              <div className="col-6">
                {DATES.map(([k, label, help, req]) => {
                  const val = v(k);
                  const locked = !!pack && !!val && val < today;
                  return (
                    <div key={k} className="form-group">
                      <label htmlFor={`pack_${k}`} className={req ? "required" : undefined}>{label}</label>{" "}
                      <i className="custom-tooltip fa fa-info-circle m-r" title={help} />
                      <input type="date" id={`pack_${k}`} name={k} required={req} readOnly={locked} className="js-datepicker form-control" defaultValue={val}
                        title={locked ? "Date passée : non modifiable" : undefined} />
                    </div>
                  );
                })}
              </div>
            </Box>
            <Box title="SONDAGE">
              <div className="form-check">
                <label className="md-switch">
                  <input type="checkbox" id="pack_isSurveyEnabled" name="is_survey_enabled"
                    defaultChecked={state?.values ? state.values.is_survey_enabled === "on" : !!pack?.is_survey_enabled} />
                  <i className="indigo" />
                  <label htmlFor="pack_isSurveyEnabled">Activation de l’étape de sondage dans le processus de commande</label>
                </label>
                <small id="pack_isSurveyEnabled_help" className="form-text text-muted">si off alors pas sondage dans le processus de commande</small>
              </div>
            </Box>
            <div className="modal-footer">
              <Link href="/catalogue/campagnes"><button className="btn dark-white p-x-md" type="button">Annuler</button></Link>
              <button type="submit" className="btn danger p-x-md btn" disabled={pending}>{pending ? "Enregistrement…" : "Enregistrer"}</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
