/** Filtre « title » de Twig : première lettre de chaque mot en majuscule, le reste en minuscules. */
export const title = (s: string | null | undefined) =>
  (s ?? "").toLowerCase().replace(/(^|[\s\-'’])(\p{L})/gu, (_, sep: string, c: string) => sep + c.toUpperCase());
