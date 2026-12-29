import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // allegati fino a 3 MB piu' i campi del modulo
    serverActions: { bodySizeLimit: "4mb" },
  },
  // exceljs va lasciato a Node (non serve impacchettarlo)
  serverExternalPackages: ["exceljs"],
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
        { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
      ],
    }, ...(process.env.NODE_ENV === "production" ? [{
      // tutto arriva dal sito stesso; gli script in linea servono a Next.js.
      // Gli allegati hanno la loro intestazione, piu' restrittiva.
      source: "/((?!allegati/).*)",
      headers: [{ key: "Content-Security-Policy", value: [
          "default-src 'self'", "script-src 'self' 'unsafe-inline'", "style-src 'self' 'unsafe-inline'",
          "img-src 'self' data: blob:", "font-src 'self'", "connect-src 'self'", "object-src 'none'",
          "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'",
        ].join("; ") }],
    }] : [])];
  },
};

export default nextConfig;
