import "server-only";
import postgres from "postgres";

// Un'unica connessione condivisa (anche tra i ricaricamenti in sviluppo).
const globale = globalThis as unknown as { __sql?: ReturnType<typeof postgres> };

export const sql =
  globale.__sql ??
  postgres(process.env.DATABASE_URL ?? "postgres://effe:effe@127.0.0.1:5432/effe", {
    max: 5,
    idle_timeout: 20,
    // Neon e gli altri Postgres gestiti richiedono TLS; in locale no
    ssl: /localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL ?? "127.0.0.1") ? false : "require",
    transform: { undefined: null },
    // le date (senza ora) restano stringhe aaaa-mm-gg: niente sorprese di fuso orario
    types: { data: { to: 1082, from: [1082], serialize: (x: string) => x, parse: (x: string) => x } },
  });

if (process.env.NODE_ENV !== "production") globale.__sql = sql;
