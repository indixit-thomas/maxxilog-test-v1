import { Suspense } from "react";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { Card, PageTitle } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { CampagneForm } from "../CampagneForm";

async function Edit({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const [c] = await db.select().from(schema.campagnes).where(eq(schema.campagnes.id, id));
  if (!c) notFound();
  const [op] = await db.select().from(schema.operations).where(eq(schema.operations.campagneId, id)).limit(1);
  return <CampagneForm values={{ ...c, opSlug: op?.slug, opNom: op?.nom, quantiteN1: op?.quantiteN1 }} />;
}

export default function Page({ params }: PageProps<"/catalogue/campagnes/[id]">) {
  return (<><PageTitle>Modifier la campagne</PageTitle>
    <Card><Suspense fallback={<p className="p-8">Chargement…</p>}><Edit params={params} /></Suspense></Card></>);
}
