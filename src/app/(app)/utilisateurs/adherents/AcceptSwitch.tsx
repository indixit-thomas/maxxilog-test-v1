"use client";
import { useState, useTransition } from "react";
import { setAccept } from "./[id]/actions";

/** Interrupteur « md-switch » Mail / SMS de la liste : la préférence est enregistrée dès le clic (comme l'original). */
export function AcceptSwitch({ id, type, on }: { id: number; type: "email" | "sms"; on: boolean }) {
  const [checked, setChecked] = useState(on);
  const [, start] = useTransition();
  return (
    <label className="md-switch">
      <input className={`has-value ${type === "sms" ? "acceptsms" : "acceptemail"}`} type="checkbox" checked={checked}
        aria-label={type === "sms" ? "Accepte les SMS" : "Accepte les e-mails"}
        onChange={(e) => {
          const next = e.target.checked;
          setChecked(next);
          start(async () => { try { await setAccept(id, type, next); } catch { setChecked(!next); } });
        }} />
      <i className="green" />
    </label>
  );
}
