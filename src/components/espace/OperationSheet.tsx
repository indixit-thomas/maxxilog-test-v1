import { fmtDate, fmtNum } from "@/components/ui";
import type { Operation } from "@/lib/commande";
import { Cover } from "@/components/Cover";

const eur = (n: number) => n.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 4 }) + " €";

/** Fiche technique d'une opération (catalogue). */
export function OperationSheet({ op }: { op: Operation }) {
  const rows: [string, React.ReactNode][] = [
    ["Nom", op.name],
    ["Validité", op.operation_validity_start_date ? `du ${fmtDate(op.operation_validity_start_date)} au ${fmtDate(op.operation_validity_end_date)}` : "–"],
    ["Livraison distributeurs", op.distributor_delivery_date ? fmtDate(op.distributor_delivery_date) : "–"],
    ["Format", op.format_width && op.format_length ? `${op.format_width} × ${op.format_length} mm` : "–"],
    ["Pages", op.nb_pages ?? "–"],
    ["Poids", op.weight ? `${op.weight} g` : "–"],
    ["Colisage", op.nb_by_package ? `${fmtNum(op.nb_by_package)} ex. par colis` : "–"],
    ["Minimum de commande", op.min_by_order ? `${fmtNum(op.min_by_order)} ex.` : "–"],
    ["Minimum par repiquage", op.min_by_repiquage ? `${fmtNum(op.min_by_repiquage)} ex.` : "–"],
    ["Prix unitaire magasin", eur(op.price_store)],
    ...(op.has_primary ? [["Prix unitaire zone primaire", eur(op.price_primary)] as [string, string]] : []),
    ...(op.has_complementary ? [["Prix unitaire zone complémentaire", eur(op.price_complementary)] as [string, string]] : []),
    ["Taxe recyclage", op.recycling_fee ? `${op.recycling_fee}` : "–"],
    ["Repiquage", op.has_repiquage ? "Oui" : "Non"],
  ];
  return (
    <div className="mt-3 border border-gray-200">
      <p className="bg-gray-50 px-4 py-2 font-semibold">{op.name}</p>
      <div className="flex flex-col gap-4 md:flex-row">
        {op.image && <div className="px-4 pt-3"><Cover image={op.image} name={op.name} className="h-[260px]" /></div>}
        <div className="flex-1">
          {op.description && <div className="px-4 pt-3 text-[14px]" dangerouslySetInnerHTML={{ __html: op.description }} />}
          <dl className="grid grid-cols-1 gap-x-8 px-4 py-3 text-[14px] md:grid-cols-2">
            {rows.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 border-b border-gray-100 py-1"><dt className="text-gray-500">{k}</dt><dd className="text-right">{v}</dd></div>
            ))}
          </dl>
        </div>
      </div>
    </div>
  );
}
