"use client";
import { useTransition } from "react";
import { FaPaperPlane } from "react-icons/fa";
import { sendWelcomeToAll } from "@/lib/member-access";

/** Envoi groupé de l'e-mail de premier accès aux adhérents jamais connectés. */
export function WelcomeAll({ count }: { count: number }) {
  const [pending, start] = useTransition();
  if (!count) return null;
  return (
    <button type="button" disabled={pending} className="flex items-center gap-2 hover:underline disabled:opacity-50"
      onClick={() => {
        if (confirm(`Envoyer l'e-mail de premier accès aux ${count} adhérents actifs qui ne se sont jamais connectés ?`))
          start(async () => alert(await sendWelcomeToAll()));
      }}>
      <FaPaperPlane className="text-gray-500" /> {pending ? "Envoi en cours…" : `E-mail de premier accès (${count} jamais connectés)`}
    </button>
  );
}
