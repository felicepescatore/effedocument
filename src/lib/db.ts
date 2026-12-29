import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import postgres from "postgres";

const URL_DB = process.env.DATABASE_URL || process.env.POSTGRES_URL || "";
/** Il database e' stato collegato? (su Vercel con Neon la variabile si aggiunge da sola) */
export const databaseConfigurato = URL_DB !== "";

// Un'unica connessione condivisa (anche tra i ricaricamenti in sviluppo).
const globale = globalThis as unknown as { __sql?: ReturnType<typeof postgres>; __tabelle?: Promise<void> };

export const sql =
  globale.__sql ??
  postgres(URL_DB || "postgres://localhost:1/non-configurato", {
    max: 5,
    idle_timeout: 20,
    connect_timeout: 10,
    // Neon e gli altri Postgres gestiti richiedono TLS; in locale no
    ssl: /localhost|127\.0\.0\.1/.test(URL_DB || "localhost") ? false : "require",
    transform: { undefined: null },
    onnotice: () => {},
    // le date (senza ora) restano stringhe aaaa-mm-gg: niente sorprese di fuso orario
    types: { data: { to: 1082, from: [1082], serialize: (x: string) => x, parse: (x: string) => x } },
  });

if (process.env.NODE_ENV !== "production") globale.__sql = sql;

/** Crea le tabelle mancanti alla prima richiesta; il blocco evita che due richieste insieme si intralcino. */
export function preparaTabelle(): Promise<void> {
  globale.__tabelle ??= (async () => {
    const schema = await readFile(path.join(process.cwd(), "db", "schema.sql"), "utf8");
    await sql.begin(async (tx) => {
      await tx`select pg_advisory_xact_lock(4242, 0)`;
      await tx.unsafe(schema);
      await tx`insert into configurazione (id, ente, ente_sigla) values (1, 'La mia organizzazione', 'EN') on conflict (id) do nothing`;
    });
  })().catch((e) => { globale.__tabelle = undefined; throw e; });
  return globale.__tabelle;
}
