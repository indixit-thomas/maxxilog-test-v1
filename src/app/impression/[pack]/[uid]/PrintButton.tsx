"use client";
export function PrintButton() {
  return <button onClick={() => window.print()} className="btn-outline text-[14px] print:hidden">Imprimer / Enregistrer en PDF</button>;
}
