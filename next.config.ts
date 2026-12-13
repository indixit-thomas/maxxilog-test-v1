import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // pdfkit lit ses polices (fichiers .afm) sur le disque : on le garde hors du bundle et on embarque ses données.
  serverExternalPackages: ["pdfkit"],
  // Envoi des visuels de couverture (4 Mo maximum) par les formulaires.
  experimental: { serverActions: { bodySizeLimit: "5mb" } },
  outputFileTracingIncludes: { "/**": ["./node_modules/pdfkit/js/data/**", "./public/img/logo.png"] },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
