// Prepara il database: crea le tabelle mancanti. Si puo' rilanciare quante volte si vuole: non tocca i dati esistenti.
// Nessun utente predefinito: il primo amministratore si crea dalla pagina di accesso con il codice del proprietario.
// Uso: npm run db:setup      (gira anche da solo prima di ogni build, se DATABASE_URL e' impostata)
//   EFFE_DATI_ESEMPIO=1   carica anche i dati di esempio (si possono caricare dopo, dall'amministrazione)
import { readFile } from "node:fs/promises";
import postgres from "postgres";
import { randomBytes, scrypt } from "node:crypto";
import { caricaDatiEsempio } from "../src/lib/dati-esempio.mjs";

const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
if (!url) {
  console.log("db-setup: DATABASE_URL non impostata, salto la preparazione del database.");
  process.exit(0);
}
// stessa impronta di src/lib/password.ts (scrypt con sale casuale)
const impronta = (p) => new Promise((ok, no) => { const sale = randomBytes(16);
  scrypt(p.normalize("NFKC"), sale, 32, { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 2 ** 20 }, (e, k) => (e ? no(e) : ok(`${sale.toString("base64")}.${k.toString("base64")}`))); });
const locale = /localhost|127\.0\.0\.1/.test(url);
const sql = postgres(url, { ssl: locale ? false : "require", max: 1, onnotice: () => {} });

try {
  await sql.unsafe(await readFile(new URL("../db/schema.sql", import.meta.url), "utf8"));
  await sql`insert into configurazione (id, ente, ente_sigla) values (1, 'La mia organizzazione', 'EN') on conflict (id) do nothing`;
  const [{ n }] = await sql`select count(*)::int as n from operatori`;
  console.log(n === 0
    ? "db-setup: tabelle pronte. Crea il primo amministratore dalla pagina /backoffice/accesso."
    : "db-setup: tabelle verificate, dati esistenti lasciati com'erano.");
  if (process.env.EFFE_DATI_ESEMPIO === "1") {
    const r = await caricaDatiEsempio(sql, impronta);
    console.log(r.caricati ? `db-setup: dati di esempio caricati (${r.documenti} documenti).` : `db-setup: ${r.motivo}`);
  }
} catch (e) {
  console.error("db-setup: errore", e.message);
  process.exitCode = 1;
} finally {
  await sql.end();
}
