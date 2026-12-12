import { FaArrowUp } from "react-icons/fa";

export function PageTitle({ children, dot = true }: { children: React.ReactNode; dot?: boolean }) {
  return (
    <h1 className="flex items-center gap-3 px-5 pt-5 pb-5 text-[32px] font-medium text-[#222]">
      {dot && <span className="h-[6px] w-[6px] rounded-full bg-brand" />}
      {children}
    </h1>
  );
}

export function Band({ children }: { children: React.ReactNode }) {
  return <div className="bg-band px-5 py-5 text-[20px] font-medium text-white">{children}</div>;
}

export function Card({ title, actions, children, className = "" }: { title?: React.ReactNode; actions?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`bg-white ${className}`}>
      {(title || actions) && (
        <div className="mx-4 flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 py-5">
          <h2 className="text-[18px] text-[#333]">{title}</h2>
          <div className="flex flex-wrap items-center gap-5 text-[15px] text-[#333]">{actions}</div>
        </div>
      )}
      {children}
    </section>
  );
}

export function Footer() {
  return (
    <>
      <a href="#top" aria-label="Haut de page" className="fixed right-8 bottom-12 z-10 flex h-[52px] w-[52px] items-center justify-center rounded-full bg-brand text-white shadow">
        <FaArrowUp />
      </a>
      <p className="px-2 py-2 text-right text-[12px] text-gray-500">
        © Copyright 2026 <b className="text-gray-600">Maxxilog</b> - v0.1.0-test
      </p>
    </>
  );
}

export function Soon({ what }: { what: string }) {
  return (
    <div className="m-5 bg-white p-10 text-center text-gray-500">
      <p className="text-lg">{what}</p>
      <p className="mt-2 text-sm">Écran à venir dans la version de test.</p>
    </div>
  );
}

export const fmtDate = (d?: string | null) => (d ? d.split("-").reverse().join("/") : "");
export const fmtNum = (n: number) => n.toLocaleString("fr-FR").replace(/ | /g, " ");
