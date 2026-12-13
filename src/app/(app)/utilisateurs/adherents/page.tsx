import { Suspense } from "react";
import Link from "next/link";
import { Card, PageTitle } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { listAdminMembers, listMemberCompaniesStores } from "@/lib/admin-members";
import { requireAdmin } from "@/lib/auth";
import { membersToInvite } from "@/lib/invitations";
import { WelcomeAll } from "./WelcomeAll";

/** Interrupteur « md-switch » de l'original (lecture seule ici : la préférence se modifie dans la fiche). */
const Switch = ({ on, label }: { on: boolean; label: string }) => (
  <label className="md-switch" title={label}><input className="has-value" type="checkbox" checked={on} readOnly disabled aria-label={label} /><i className="green" /></label>
);
const div = <div className="box-divider m-a-0" />;

async function Adh({ searchParams }: { searchParams: PageProps<"/utilisateurs/adherents">["searchParams"] }) {
  const { inactifs } = await searchParams;
  const rows = await listAdminMembers(inactifs === "1");
  return (
    <DataTable cols={["Id adhérent", "Nom", "Prénoms", "Nbre Mag.", "Mag. 1", "CP Mag. 1", "Mag. 2", "CP Mag. 2", "Mag. 3", "CP Mag. 3", "Mag. 4", "CP Mag. 4", "Zone géographique", "Mail", "SMS", "Actif", ""].map((label) => ({ label }))}
      rows={rows.map((r) => {
        const mags = [0, 1, 2, 3].flatMap((i) => [r.mags[i]?.name ?? "", r.mags[i]?.zip ?? ""]);
        return {
          key: r.id, search: `${r.code} ${r.name} ${r.surnames} ${mags.join(" ")}`,
          sort: [r.code, r.name, r.surnames, r.mags.length, ...mags, r.zone ?? "", +r.accept_email, +r.accept_sms, +r.is_active, ""],
          cells: [r.code, r.name, r.surnames, r.mags.length, ...mags, r.zone ?? "", <Switch key="m" on={r.accept_email} label="E-mail" />, <Switch key="s" on={r.accept_sms} label="SMS" />,
            r.is_active ? "Oui" : "Non", <Link key="e" className="edit" href={`/utilisateurs/adherents/${r.id}`} title="Modifier"><i className="fa fa-fw fa-edit text-muted text-lg m-l" /></Link>],
        };
      })} />
  );
}

async function Soc() {
  const rows = await listMemberCompaniesStores();
  return (
    <DataTable cols={["Id adhérent", "Nom", "Prénoms", "Code société", "Nom société", "Code magasin", "Nom magasin"].map((label) => ({ label }))}
      rows={rows.map((r, i) => ({ key: i, search: Object.values(r).join(" "), sort: [r.code, r.name, r.surnames, r.ccode, r.cname, r.scode, r.sname],
        cells: [r.code, r.name, r.surnames, r.ccode, r.cname, r.scode, r.sname] }))} />
  );
}

async function Welcome() {
  await requireAdmin();
  return <WelcomeAll count={(await membersToInvite()).length} />;
}

async function InactiveLink({ searchParams }: { searchParams: PageProps<"/utilisateurs/adherents">["searchParams"] }) {
  const { inactifs } = await searchParams;
  return inactifs === "1"
    ? <Link href="/utilisateurs/adherents"><i className="fa fa-fw fa-user text-muted" /> <span>Masquer les adhérents inactifs</span></Link>
    : <Link href="/utilisateurs/adherents?inactifs=1"><i className="fa fa-fw fa-user text-muted" /> <span>Afficher les adhérents inactifs</span></Link>;
}

export default function Page({ searchParams }: PageProps<"/utilisateurs/adherents">) {
  return (
    <>
      <PageTitle>Gestion des adhérents</PageTitle>
      <Card title="Liste des adhérents" actions={<>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- téléchargement de fichier, pas une page */}
        <a href="/api/export/adherents"><i className="fa fa-fw fa-download text-muted" /> <span>Export des adhérents</span></a>{" "}
        <Suspense><Welcome /></Suspense>{" "}
        <Suspense><InactiveLink searchParams={searchParams} /></Suspense>
      </>}>
        {div}
        <div className="table-responsive"><Suspense fallback={<p className="p-a">Chargement…</p>}><Adh searchParams={searchParams} /></Suspense></div>
      </Card>
      <Card title="Liste des sociétés et des magasins des adhérents">
        {div}
        <div className="table-responsive"><Suspense fallback={<p className="p-a">Chargement…</p>}><Soc /></Suspense></div>
      </Card>
    </>
  );
}
