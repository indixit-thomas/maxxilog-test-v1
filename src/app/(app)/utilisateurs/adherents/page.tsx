import { Suspense } from "react";
import Link from "next/link";
import { Card, PageTitle } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { department, listAdminMembers, listMemberCompaniesStores } from "@/lib/admin-members";
import { requireAdmin } from "@/lib/auth";
import { membersToInvite } from "@/lib/invitations";
import { WelcomeAll } from "./WelcomeAll";
import { AcceptSwitch } from "./AcceptSwitch";

const div = <div className="box-divider m-a-0" />;

// Colonnes et priorités « responsive » de l'original (templates/user/members.html.twig, js/pages/members.js).
const COLS: [string, number, boolean?][] = [
  ["Id adhérent", 1], ["Nom", 2], ["Prénoms", 3], ["Nbre Mag.", 4], ["Mag. 1", 5], ["CP Mag. 1", 6], ["Mag. 2", 7], ["CP Mag. 2", 9],
  ["Mag. 3", 10], ["CP Mag. 3", 11], ["Mag. 4", 100], ["CP Mag. 4", 101], ["Mag. 5", 102], ["CP Mag. 5", 103], ["Tel", 104], ["Fax", 105],
  ["Port", 106], ["Email", 107], ["Identifiant", 108], ["Zone géographique", 12], ["Version de catalogue", 109], ["Mail", 13, false],
  ["SMS", 14, false], ["Actif", 15], ["Peut commander", 110], ["", 16, false],
];

async function Adh({ searchParams }: { searchParams: PageProps<"/utilisateurs/adherents">["searchParams"] }) {
  const { filtre } = await searchParams;
  const rows = await listAdminMembers(filtre === "actifs");
  return (
    <DataTable cols={COLS.map(([label, , sortable]) => ({ label, sortable }))} responsive={COLS.map(([, p]) => p)}
      rows={rows.map((r) => {
        const mags = [0, 1, 2, 3, 4].flatMap((i) => [r.mags[i]?.name ?? "", r.mags[i] ? department(r.mags[i].zip) : ""]);
        const text = [r.code, r.name, r.surnames, r.mags.length, ...mags, r.phone ?? "", r.fax ?? "", r.cellphone ?? "", r.email ?? "", r.username,
          r.zone ?? "", r.version ?? ""];
        return {
          key: r.id, search: text.join(" "),
          sort: [...text, "", "", r.is_active ? "Oui" : "Non", r.is_can_order ? "Oui" : "Non", ""],
          cells: [...text, <AcceptSwitch key="m" id={r.id} type="email" on={r.accept_email} />, <AcceptSwitch key="s" id={r.id} type="sms" on={r.accept_sms} />,
            r.is_active ? "Oui" : "Non", r.is_can_order ? "Oui" : "Non",
            <Link key="e" className="edit" href={`/utilisateurs/adherents/${r.id}`}><i className="fa fa-fw fa-edit text-muted text-lg m-l" /></Link>],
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
  const { filtre } = await searchParams;
  return filtre === "actifs"
    ? <Link href="/utilisateurs/adherents"><i className="fa fa-fw fa-users text-muted" /> <span>Afficher tous les adhérents</span></Link>
    : <Link href="/utilisateurs/adherents?filtre=actifs"><i className="fa fa-fw fa-user text-muted" /> <span>Masquer les adhérents inactifs</span></Link>;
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
