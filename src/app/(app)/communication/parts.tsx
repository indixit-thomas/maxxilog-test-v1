import Link from "next/link";
import { connection } from "next/server";
import { messagingConfig } from "@/lib/messaging";

const TABS = [
  { href: "/communication", label: "Envoyer un message" },
  { href: "/communication/actualites", label: "Actualités" },
  { href: "/communication/relances", label: "Gestion des relances" },
  { href: "/communication/journal", label: "Journal des envois" },
  { href: "/communication/parametres", label: "Paramètres d'envoi" },
];

export function CommTabs({ active }: { active: string }) {
  return (
    <nav className="mb-5 flex flex-wrap gap-2">
      {TABS.map((t) => (
        <Link key={t.href} href={t.href}
          className={`rounded border px-4 py-2 text-[14px] ${t.href === active ? "border-brand bg-brand text-white" : "border-brand bg-white text-brand hover:bg-brand/10"}`}>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}

/** Rappel permanent du mode d'envoi, pour éviter toute surprise. */
export async function ModeBanner() {
  await connection();
  const c = messagingConfig();
  if (c.mode === "reel") return (
    <p className="mb-5 bg-red-50 p-3 text-[14px] text-red-800"><strong>Mode réel :</strong> les messages partent vers les vrais destinataires.</p>);
  if (c.mode === "test") return (
    <p className="mb-5 bg-amber-50 p-3 text-[14px] text-amber-800"><strong>Mode test :</strong> tous les messages sont redirigés vers {c.testEmail ?? "(adresse de test non renseignée)"}{c.testPhone ? ` et ${c.testPhone}` : ""}. Aucun adhérent ne reçoit rien.</p>);
  return (
    <p className="mb-5 bg-blue-50 p-3 text-[14px] text-blue-900"><strong>Mode simulation :</strong> aucun message ne part. Chaque envoi est seulement enregistré dans le journal, où vous pouvez le relire. Voir <Link href="/communication/parametres" className="underline">Paramètres d&apos;envoi</Link>.</p>);
}
