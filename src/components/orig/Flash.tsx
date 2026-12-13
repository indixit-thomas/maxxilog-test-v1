"use client";
import { useEffect, useState } from "react";

/** Message de confirmation laissé par l'action précédente (cookie « flash »), affiché une fois comme flash.html.twig. */
export function Flash() {
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    const m = document.cookie.match(/(?:^|; )flash=([^;]*)/);
    if (!m) return;
    document.cookie = "flash=; Max-Age=0; path=/";
    setMsg(decodeURIComponent(m[1])); // eslint-disable-line react-hooks/set-state-in-effect
  }, []);
  if (!msg) return null;
  return <Alert kind="success" onClose={() => setMsg(null)}>{msg}</Alert>;
}

export function Alert({ kind, children, onClose }: { kind: "success" | "danger"; children: React.ReactNode; onClose?: () => void }) {
  const [open, setOpen] = useState(true);
  if (!open) return null;
  return (
    <div className="row justify-content-md-center row-padding-1">
      <div className="col-8">
        <div className={`alert alert-${kind} alert-dismissible fade show`} role="alert">
          {children}
          <button type="button" className="close alert-button" aria-label="Close" onClick={() => { setOpen(false); onClose?.(); }}>
            <span aria-hidden="true">&times;</span>
          </button>
        </div>
      </div>
    </div>
  );
}
