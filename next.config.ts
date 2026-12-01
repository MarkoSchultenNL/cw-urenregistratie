import type { NextConfig } from "next";
import os from "node:os";
import pkg from "./package.json" with { type: "json" };

// Alleen voor `next dev`: de eigen netwerkadressen van deze pc toestaan, zodat een tablet
// in hetzelfde netwerk de zuil kan openen via http://<ip-van-deze-pc>:3000/kiosk.
// Zonder dit blokkeert Next de scripts voor elk ander adres dan localhost.
const lanAddresses = Object.values(os.networkInterfaces())
  .flat()
  .filter((n) => n && n.family === "IPv4" && !n.internal)
  .map((n) => n!.address);

const nextConfig: NextConfig = {
  allowedDevOrigins: lanAddresses,
  env: { NEXT_PUBLIC_APP_VERSION: pkg.version },
  // Alles is per aanvraag dynamisch (database + Teamleader); geen component-caching.
  cacheComponents: false,
  output: "standalone",
  serverExternalPackages: ["better-sqlite3", "pdfkit"],
  // Lettertypen voor de PDF-rapporten moeten mee in de standalone-build
  outputFileTracingIncludes: { "/admin/rapportage/**": ["./assets/fonts/*.ttf"] },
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
