"use client";
import { useState } from "react";

/** Bloc repliable (data-toggle="collapse" de Bootstrap). */
export function Collapse({ id, label, className, children }: { id: string; label: React.ReactNode; className?: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className={className}>
        <a href={`#${id}`} role="button" aria-expanded={open} aria-controls={id} className={open ? "" : "collapsed"}
          onClick={(e) => { e.preventDefault(); setOpen(!open); }}>
          {label}
        </a>
      </div>
      <div className={`collapse${open ? " show" : ""}`} id={id}>{children}</div>
    </>
  );
}
