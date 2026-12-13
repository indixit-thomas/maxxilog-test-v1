import { Suspense } from "react";
import { OrigShell } from "@/components/orig/OrigShell";
import { MemberAside } from "@/components/orig/MemberAside";
import { getMember } from "@/lib/member";
import { getMemberPacks } from "@/lib/commande";
import { title } from "@/lib/text";
import { stopActAs } from "./actions";

async function Aside() {
  const m = await getMember();
  const { open } = await getMemberPacks(m.jcUserId);
  return <MemberAside hasPack={open.length > 0} greeting={<>Bonjour {m.civilite}<br />{title(m.prenom)}<br />{title(m.nom)}</>} />;
}

async function HeaderGreeting() {
  const m = await getMember();
  return <>Bonjour {m.civiliteLongue} {title(m.prenom)} {title(m.nom)}</>;
}

async function AdminBanner() {
  const m = await getMember();
  if (!m.asAdmin) return null;
  return (
    <div className="alert alert-warning m-b-0 d-flex justify-content-between align-items-center" style={{ borderRadius: 0 }}>
      <span>Vous consultez l&apos;espace de l&apos;adhérent <b>{title(m.prenom)} {title(m.nom)}</b> ({m.code}). Les modifications sont enregistrées en son nom.</span>
      <form action={stopActAs}><button className="btn btn-bleu-bordure" style={{ marginTop: 0, padding: "8px 18px" }}>Revenir à l&apos;administration</button></form>
    </div>
  );
}

export default function EspaceLayout({ children }: LayoutProps<"/espace">) {
  return (
    <OrigShell aside={<Suspense fallback={<MemberAside hasPack={false} greeting="Bonjour" />}><Aside /></Suspense>}
      greeting={<Suspense fallback="Bonjour"><HeaderGreeting /></Suspense>}>
      <Suspense><AdminBanner /></Suspense>
      {children}
    </OrigShell>
  );
}
