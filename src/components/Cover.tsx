/** Visuel de couverture d'une opération (rien si l'opération n'en a pas). */
export function Cover({ image, name, className = "h-[160px]" }: { image: string | null | undefined; name: string; className?: string }) {
  if (!image) return null;
  return <img src={`/visuels/${encodeURIComponent(image)}`} alt={`Couverture ${name}`} loading="lazy" className={`border border-gray-100 object-contain ${className}`} />;
}
