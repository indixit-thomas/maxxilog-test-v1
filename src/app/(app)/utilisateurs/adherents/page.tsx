import { Suspense } from "react";
import { FaDownload, FaUpload, FaUser, FaPlusCircle, FaRegEdit } from "react-icons/fa";
import { Card, PageTitle } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { Toggle } from "@/components/Toggle";
import { getAdherents, getAdherentSocietesMagasins } from "@/lib/data";

async function Adh() {
  const rows = await getAdherents();
  const m = (r: (typeof rows)[number], i: number) => r.mags?.[i];
  return (
    <DataTable cols={["Id adhérent", "Nom", "Prénoms", "Nbre Mag.", "Mag. 1", "CP Mag. 1", "Mag. 2", "CP Mag. 2", "Mag. 3", "CP Mag. 3", "Mag. 4", "CP Mag. 4", "Zone géographique", "Mail", "SMS", "Actif", ""].map((label) => ({ label }))}
      rows={rows.map((r) => {
        const mags = [0, 1, 2, 3].flatMap((i) => [m(r, i)?.nom ?? "", m(r, i)?.cp ?? ""]);
        return { key: r.id, search: `${r.code} ${r.nom} ${r.prenoms} ${mags.join(" ")}`,
          sort: [r.code, r.nom, r.prenoms, r.mags?.length ?? 0, ...mags, r.zone, +r.optin_mail, +r.optin_sms, +r.actif, ""],
          cells: [<span key="c" className="flex items-start gap-2"><FaPlusCircle className="mt-1 text-[#3cb54a]" />{r.code}</span>, r.nom, r.prenoms, r.mags?.length ?? 0, ...mags, r.zone,
            <Toggle key="m" on={r.optin_mail} />, <Toggle key="s" on={r.optin_sms} />, r.actif ? "Oui" : "Non", <FaRegEdit key="e" className="text-[20px] text-gray-600" />] };
      })} />
  );
}
async function Soc() {
  const rows = await getAdherentSocietesMagasins();
  return (
    <DataTable cols={["Id adhérent", "Nom", "Prénoms", "Code société", "Nom société", "Code magasin", "Nom magasin"].map((label) => ({ label }))}
      rows={rows.map((r, i) => ({ key: i, search: Object.values(r).join(" "), sort: [r.code, r.nom, r.prenoms, r.scode, r.snom, r.mcode, r.mnom], cells: [r.code, r.nom, r.prenoms, r.scode, r.snom, r.mcode, r.mnom] }))} />
  );
}
export default function Page() {
  return (<><PageTitle dot={false}>Gestion des adhérents</PageTitle>
    <Card className="mt-8" title="Liste des adhérents" actions={<>
      <a href="/api/export/adherents" className="flex items-center gap-2"><FaDownload className="text-gray-500" /> Export des adhérents</a>
      <span className="flex items-center gap-2"><FaUpload className="text-gray-500" /> Import - Mise à jour des adhérents</span>
      <span className="flex items-center gap-2"><FaUser className="text-gray-500" /> Masquer les adhérents inactifs</span></>}>
      <Suspense fallback={<p className="p-6">Chargement…</p>}><Adh /></Suspense></Card>
    <Card className="mt-16" title="Liste des sociétés et des magasins des adhérents">
      <Suspense fallback={<p className="p-6">Chargement…</p>}><Soc /></Suspense></Card></>);
}
