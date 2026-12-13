import { Suspense } from "react";
import Link from "next/link";
import { FaDownload, FaUser, FaRegEdit } from "react-icons/fa";
import { Card, PageTitle } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { Toggle } from "@/components/Toggle";
import { listAdminMembers, listMemberCompaniesStores } from "@/lib/admin-members";
import { requireAdmin } from "@/lib/auth";
import { membersToInvite } from "@/lib/invitations";
import { WelcomeAll } from "./WelcomeAll";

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
          cells: [r.code, r.name, r.surnames, r.mags.length, ...mags, r.zone ?? "", <Toggle key="m" on={r.accept_email} />, <Toggle key="s" on={r.accept_sms} />,
            r.is_active ? "Oui" : "Non", <Link key="e" href={`/utilisateurs/adherents/${r.id}`} title="Modifier"><FaRegEdit className="text-[20px] text-gray-600" /></Link>],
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
    ? <Link href="/utilisateurs/adherents" className="flex items-center gap-2 hover:underline"><FaUser className="text-gray-500" /> Masquer les adhérents inactifs</Link>
    : <Link href="/utilisateurs/adherents?inactifs=1" className="flex items-center gap-2 hover:underline"><FaUser className="text-gray-500" /> Afficher les adhérents inactifs</Link>;
}

export default function Page({ searchParams }: PageProps<"/utilisateurs/adherents">) {
  return (
    <>
      <PageTitle dot={false}>Gestion des adhérents</PageTitle>
      <Card className="mt-8" title="Liste des adhérents" actions={<>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- téléchargement de fichier, pas une page */}
        <a href="/api/export/adherents" className="flex items-center gap-2 hover:underline"><FaDownload className="text-gray-500" /> Export des adhérents</a>
        <Suspense><Welcome /></Suspense>
        <Suspense><InactiveLink searchParams={searchParams} /></Suspense>
      </>}>
        <Suspense fallback={<p className="p-6">Chargement…</p>}><Adh searchParams={searchParams} /></Suspense>
      </Card>
      <Card className="mt-16" title="Liste des sociétés et des magasins des adhérents">
        <Suspense fallback={<p className="p-6">Chargement…</p>}><Soc /></Suspense>
      </Card>
    </>
  );
}
