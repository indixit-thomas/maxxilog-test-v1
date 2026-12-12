import { Suspense } from "react";
import Link from "next/link";
import { FaPlusCircle, FaPencilAlt, FaHourglassHalf, FaCubes, FaMapMarkerAlt, FaEuroSign, FaTruck, FaNewspaper } from "react-icons/fa";
import { Band, PageTitle, fmtDate } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { getCampagnesEnCours, getCampagnesTerminees, getOperationsByCampagne, getOperationsHorsCampagne } from "@/lib/data";

const Y = "text-[#f5b800]";

async function Tables() {
  const [enCours, terminees, ops, hors] = await Promise.all([getCampagnesEnCours(), getCampagnesTerminees(), getOperationsByCampagne(), getOperationsHorsCampagne()]);
  const opsOf = (id: number) => ops.filter((o) => o.campagneId === id);
  const exportsIcons = (slug: string, cls: string, full = true) => (
    <span className={`flex gap-3 text-[18px] ${cls}`}>
      <a href={`/api/export/${slug}?etape=1`} title="Commandes"><FaCubes /></a>
      <a href={`/api/export/${slug}?etape=2`} title="Livraisons"><FaMapMarkerAlt /></a>
      <a href={`/api/export/${slug}?etape=3`} title="Facturation"><FaEuroSign /></a>
      {full && <a href={`/api/export/${slug}?etape=4`} title="Devis transport"><FaTruck /></a>}
      {full && <a href={`/api/export/${slug}?etape=6`} title="Récapitulatif"><FaNewspaper /></a>}
    </span>
  );
  return (
    <>
      <section className="bg-white">
        <Band>Campagnes en cours</Band>
        <div className="px-8 py-10">
          <Link href="/catalogue/campagnes/nouvelle" className="btn-outline mb-8 ml-2 text-[14px]"><FaPlusCircle /> Ajouter une campagne</Link>
          <DataTable cols={[{ label: "Nom" }, { label: "Slug" }, { label: "Opérations" }, { label: "Date de début" }, { label: "Date de fin" }, { label: "Commandes" }, { label: "Actions" }]}
            rows={enCours.map((c) => ({
              key: c.id, search: `${c.nom} ${c.slug}`, sort: [c.nom, c.slug, "", c.dateDebut, c.dateFin, "", ""],
              cells: [c.nom, c.slug,
                <ul key="o" className="list-disc pl-5">{opsOf(c.id).map((o) => <li key={o.id}><Link href={`/operations/${o.slug}/etape-1`} className="hover:underline">{o.slug} - {o.nom}</Link></li>)}</ul>,
                fmtDate(c.dateDebut), fmtDate(c.dateFin), "",
                <span key="a" className={`flex gap-3 text-[20px] ${Y}`}><Link href={`/catalogue/campagnes/${c.id}`} title="Modifier"><FaPencilAlt /></Link><FaHourglassHalf title="En cours" /></span>],
            }))} />
        </div>
      </section>
      <section className="mt-5 bg-white">
        <Band>Campagnes terminées</Band>
        <div className="px-8 py-10">
          <DataTable cols={[{ label: "Nom" }, { label: "Slug" }, { label: "Opération" }, { label: "Date de début" }, { label: "Date de fin" }, { label: "Exports" }]}
            rows={terminees.map((c) => ({
              key: c.id, search: `${c.nom} ${c.slug}`, sort: [c.nom, c.slug, "", c.dateDebut, c.dateFin, ""],
              cells: [c.nom, c.slug,
                <div key="o">{opsOf(c.id).map((o) => <p key={o.id} className="flex items-center gap-1"><FaCubes className={Y} /> {o.slug} - {o.nom}</p>)}</div>,
                fmtDate(c.dateDebut), fmtDate(c.dateFin), exportsIcons(opsOf(c.id)[0]?.slug ?? "", Y)],
            }))} />
        </div>
      </section>
      <section className="mt-5 bg-white">
        <Band>Opérations hors campagne terminées</Band>
        <div className="px-8 py-10">
          <DataTable cols={[{ label: "Nom" }, { label: "Description", className: "max-w-[320px]" }, { label: "Slug" }, { label: "Pack" }, { label: "Date de début de validité" }, { label: "Date limite de commande" }, { label: "Date limite demande livraison" }, { label: "Date de fin de validité" }, { label: "Voir" }]}
            rows={hors.map((o) => ({
              key: o.id, search: `${o.nom} ${o.slug} ${o.description}`, sort: [o.nom, o.description, o.slug, "", o.dateDebutValidite, o.dateLimiteCommande, o.dateLimiteLivraison, o.dateFinValidite, ""],
              cells: [o.nom, o.description, o.slug, o.pack ? "Oui" : "Non", fmtDate(o.dateDebutValidite), fmtDate(o.dateLimiteCommande), fmtDate(o.dateLimiteLivraison), fmtDate(o.dateFinValidite), exportsIcons(o.slug, "text-gray-500", false)],
            }))} />
        </div>
      </section>
    </>
  );
}

export default function Page() {
  return (
    <>
      <PageTitle>Gestion des Campagnes</PageTitle>
      <Suspense fallback={<p className="bg-white p-8">Chargement…</p>}><Tables /></Suspense>
    </>
  );
}
