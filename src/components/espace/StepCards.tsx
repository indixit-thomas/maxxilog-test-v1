import Link from "next/link";
import { FaCheck } from "react-icons/fa";
import { fmtDate } from "@/components/ui";
import type { Pack, Steps } from "@/lib/commande-rules";

export const STEP_DEFS = [
  { key: "etape-1", title: "Étape 1", sub: "Quantités et repiquages", done: (s: Steps) => s.s1, deadline: (p: Pack) => p.order_deadline },
  { key: "etape-2", title: "Étape 2", sub: "Lieux de livraison", done: (s: Steps) => s.s2, deadline: (p: Pack) => p.delivery_deadline },
  { key: "etape-3", title: "Étape 3", sub: "Facturation", done: (s: Steps) => s.s3, deadline: (p: Pack) => p.billing_deadline },
  { key: "etape-4", title: "Étape 4", sub: "Livraison cadencée", done: (s: Steps) => s.s4, deadline: (p: Pack) => p.cadenced_deliveries_deadline ?? p.delivery_deadline },
  { key: "etape-5", title: "Étape 5", sub: "Options", done: (s: Steps) => s.s5, deadline: (p: Pack) => p.options_deadline ?? p.order_deadline },
  { key: "recapitulatif", title: "Récapitulatif", sub: "Synthèse de votre commande", done: (s: Steps) => s.validated, deadline: (p: Pack) => p.order_deadline },
] as const;

/** Cartes des étapes (vertes avec coche quand elles sont terminées). */
export function StepCards({ pack, steps, current }: { pack: Pack; steps: Steps; current?: string }) {
  return (
    <div className={`grid grid-cols-1 gap-4 p-5 ${["md:grid-cols-4", "md:grid-cols-5", "md:grid-cols-6"][+steps.has4 + +steps.has5]}`}>
      {STEP_DEFS.filter((d) => (d.key !== "etape-4" || steps.has4) && (d.key !== "etape-5" || steps.has5)).map((d) => {
        const done = d.done(steps);
        const active = current === d.key;
        return (
          <Link key={d.key} href={`/espace/campagnes/${pack.slug}/${d.key}`}
            className={`relative block border-2 p-4 transition hover:shadow ${done ? "border-teal bg-teal/10" : "border-gray-200 bg-white"} ${active ? "ring-2 ring-brand" : ""}`}>
            {done && <FaCheck className="absolute top-3 right-3 text-teal" />}
            <p className="text-[18px] font-semibold text-brand">{d.title}</p>
            <p className="text-[14px]">{d.sub}</p>
            <p className="mt-2 text-[12px] text-gray-500">Avant le {fmtDate(d.deadline(pack))}</p>
          </Link>
        );
      })}
    </div>
  );
}
