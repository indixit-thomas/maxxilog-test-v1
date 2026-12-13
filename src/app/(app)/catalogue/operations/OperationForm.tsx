"use client";
/* eslint-disable @next/next/no-img-element -- visuels servis par la route protégée /visuels, hors optimiseur d'images */
import Link from "next/link";
import { useActionState } from "react";
import { RichText } from "@/components/RichText";
import { Alert } from "@/components/orig/Flash";
import { saveOperation, type OpFormState } from "./actions";
import type { OpForm } from "@/lib/admin-operations";

/** Bloc de formulaire d'origine (operation/_form_operation.html.twig). */
function Box({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="box">
      <div className="box-header"><h3>{title}</h3></div>
      <div className="box-divider m-a-0" />
      <div className="box-body p-v-md"><div className="row">{children}</div></div>
    </div>
  );
}

export function OperationForm({ op, packId, back }: { op: Partial<OpForm>; packId: number | null; back: string }) {
  const [state, action, pending] = useActionState<OpFormState, FormData>(saveOperation.bind(null, op.id ?? null, packId), undefined);
  const v = (k: keyof OpForm) => state?.values?.[k] ?? (op[k] == null ? "" : String(op[k]));
  const checked = (k: keyof OpForm) => (state?.values ? state.values[k] === "on" : !!op[k]);
  const field = (k: keyof OpForm, label: string, type = "text", help?: string) => (
    <div className="form-group">
      <label htmlFor={`operation_${k}`}>{label}</label>{" "}
      {help && <i className="custom-tooltip fa fa-info-circle m-r" title={help} />}
      <input id={`operation_${k}`} name={k} type={type} defaultValue={v(k)} step={type === "number" ? "any" : undefined}
        className={`form-control${type === "date" ? " js-datepicker" : ""}`} style={k === "slug" ? { textTransform: "uppercase" } : undefined} />
    </div>
  );
  const flag = (k: keyof OpForm, label: string) => (
    <div className="form-check m-b-sm">
      <label className="md-switch">
        <input type="checkbox" id={`operation_${k}`} name={k} defaultChecked={checked(k)} />
        <i className="indigo" />
        <label htmlFor={`operation_${k}`}>{label}</label>
      </label>
    </div>
  );
  const buttons = (
    <div className="modal-footer">
      <Link href={back}><button className="btn dark-white p-x-md" type="button">Retour</button></Link>
      <button type="submit" className="btn danger p-x-md" disabled={pending}>{pending ? "Enregistrement…" : op.id ? "Enregistrer les modifications" : "Enregistrer"}</button>
    </div>
  );
  return (
    <div className="padding">
      <div className="box">
        <div className="padding">
          <form action={action} name="operation">
            {buttons}
            {state?.error && <Alert key={state.error} kind="danger">{state.error}</Alert>}
            <Box title="INFORMATIONS GÉNÉRALES SUR L'OP">
              <div className="col-sm-9 col-md-9 col-lg-6">
                {field("name", "Nom de l'OP", "text", "Identification littérale de l'OP (ex: NOEL 2020)")}
                {field("slug", "Slug de l'OP", "text", "Codification de l'OP (ex: 21NOEL)")}
                <div className="form-group">
                  <label>Description de l&apos;OP</label>{" "}
                  <i className="custom-tooltip fa fa-info-circle m-r" title="Énumération des caractéristiques de l'OP" />
                  <RichText name="description" defaultValue={v("description")} />
                </div>
              </div>
              <div className="col-sm-3 col-md-3 col-lg-6">
                <label htmlFor="operation_image_file" className="col-form-label label-file">Visuel de l&apos;OP</label>
                <div className="m-b-sm">
                  {op.image
                    ? <img src={`/visuels/${encodeURIComponent(op.image)}`} alt={`Couverture ${op.name ?? ""}`} style={{ maxHeight: 220, maxWidth: "100%" }} />
                    : <p className="text-muted">Aucun visuel pour l&apos;instant.</p>}
                </div>
                <input type="file" id="operation_image_file" name="image_file" accept="image/jpeg,image/png,image/webp" className="form-control" />
                <small className="form-text text-muted">JPEG, PNG ou WebP, 4 Mo maximum.</small>
                {op.image && flag("image_remove" as keyof OpForm, "Retirer le visuel")}
              </div>
            </Box>
            <Box title="DÉTAILS LOGISTIQUES & MINIMUM DE COMMANDE">
              <div className="col-sm-6 col-md-6 col-lg-3">
                {field("nb_pages", "Nbr de pages 1 ex.", "number")}
                {field("format_width", "Format 1 ex. (W) en mm", "number")}
                {field("format_length", "Format 1 ex. (H) en mm", "number")}
                {field("format_thickness", "Format 1 ex. (T) en mm", "number")}
                {field("weight", "Poids 1 ex. en Kg", "number")}
                {field("nb_by_package", "Nbr ex. par \"paquet\"", "number")}
                {field("nb_by_pallet", "Nbr de paquets par palette", "number")}
                {field("min_by_order", "Nbr mini d'ex. par commande", "number")}
                {field("min_by_repiquage", "Nbr mini d'ex. par repiquage", "number")}
                {field("recycling_fee", "Taxe recyclage", "number")}
              </div>
            </Box>
            <Box title="PRIX UNITAIRES HT">
              <div className="col-sm-6 col-lg-4">{field("price_store", "Prix magasin (€ / ex.)", "number")}</div>
              <div className="col-sm-6 col-lg-4">{field("price_primary", "Prix zone primaire (€ / ex.)", "number")}</div>
              <div className="col-sm-6 col-lg-4">{field("price_complementary", "Prix zone complémentaire (€ / ex.)", "number")}</div>
            </Box>
            <Box title="INFORMATIONS DATES BUTOIR">
              <div className="col-6">
                {field("operation_validity_start_date", "Date de début de validité du catalogue", "date", "Date à partir de laquelle le catalogue sera valide")}
                {field("operation_validity_end_date", "Date de fin de validité du catalogue", "date", "Date à partir de laquelle le catalogue ne sera plus valide")}
              </div>
              <div className="col-6">
                {field("distributor_delivery_date", "Date limite de livraison aux prestataires de distribution", "date",
                  "Date limite à laquelle les catalogues seront livrés aux prestataires de distribution")}
              </div>
            </Box>
            <Box title="OPTIONS DE REPIQUAGE">
              <div className="col-12">
                {flag("has_repiquage", "Repiquage")}
                {flag("is_repiquage_from_hq", "Repiquage géré par le siège")}
              </div>
            </Box>
            <Box title="OPTIONS DE COMMANDE">
              <div className="col-12">
                {flag("is_order_not_mandatory", "Commande non obligatoire")}
                {flag("is_primary_area", "Quantité zone primaire")}
                {flag("complementary_quantity", "Quantité zone complémentaire")}
                {flag("has_cadenced_deliveries", "Livraisons cadencées")}
                {flag("is_contact_for_options_enabled", "Étape 5 : contact pour les options Carte Magique")}
              </div>
            </Box>
            {buttons}
          </form>
        </div>
      </div>
    </div>
  );
}
