import { cookies } from "next/headers";
import Link from "next/link";
import { connection } from "next/server";
import { messagingConfig } from "@/lib/messaging";

/** Rappel permanent du mode d'envoi, pour éviter toute surprise (encadré d'alerte du thème d'origine). */
export async function ModeBanner() {
  await connection();
  const c = messagingConfig();
  const [kind, body] = c.mode === "reel"
    ? ["danger", <><strong>Mode réel :</strong> les messages partent vers les vrais destinataires.</>]
    : c.mode === "test"
      ? ["warning", <><strong>Mode test :</strong> tous les messages sont redirigés vers {c.testEmail ?? "(adresse de test non renseignée)"}{c.testPhone ? ` et ${c.testPhone}` : ""}. Aucun adhérent ne reçoit rien.</>]
      : ["info", <><strong>Mode simulation :</strong> aucun message ne part. Chaque envoi est seulement enregistré dans le <Link href="/communication/journal">journal des envois</Link>. Voir les <Link href="/communication/parametres">paramètres d&apos;envoi</Link>.</>];
  return <div className={`alert alert-${kind} m-b-0`} role="status">{body}</div>;
}

/** Message de confirmation affiché une fois sur la page suivante (cookie lu par le composant Flash d'origine). */
export async function setFlash(msg: string) {
  (await cookies()).set("flash", msg, { path: "/", maxAge: 60, sameSite: "lax" });
}
