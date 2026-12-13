"use client";
import { useTransition } from "react";
import { sendWelcomeToAll } from "@/lib/member-access";

/** Envoi groupé de l'e-mail de premier accès aux adhérents jamais connectés. */
export function WelcomeAll({ count }: { count: number }) {
  const [pending, start] = useTransition();
  if (!count) return null;
  return (
    <button type="button" disabled={pending} className="btn btn-link p-a-0" style={{ color: "inherit", verticalAlign: "baseline" }}
      onClick={() => {
        if (confirm(`Envoyer l'e-mail de premier accès aux ${count} adhérents actifs qui ne se sont jamais connectés ?`))
          start(async () => alert(await sendWelcomeToAll()));
      }}>
      <i className="fa fa-fw fa-paper-plane text-muted" /> <span>{pending ? "Envoi en cours…" : `E-mail de premier accès (${count} jamais connectés)`}</span>
    </button>
  );
}
