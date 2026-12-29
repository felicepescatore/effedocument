import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // allegati fino a 3 MB piu' i campi del modulo
    serverActions: { bodySizeLimit: "4mb" },
  },
  // bwip-js va lasciato a Node (non serve impacchettarlo)
  serverExternalPackages: ["bwip-js", "exceljs"],
  poweredByHeader: false,
  // lo schema serve anche a runtime: le tabelle si creano alla prima richiesta
  outputFileTracingIncludes: { "/**": ["./db/schema.sql"] },
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      ],
    }];
  },
};

export default nextConfig;
