// Prepara il database: crea le tabelle mancanti e, se il database e' vuoto, carica i dati di esempio.
// Si puo' rilanciare quante volte si vuole: non tocca i dati esistenti.
// Uso: npm run db:setup      (gira anche da solo prima di ogni build, se DATABASE_URL e' impostata)
import { readFile } from "node:fs/promises";
import postgres from "postgres";

const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
if (!url) {
  console.log("db-setup: DATABASE_URL non impostata, salto la preparazione del database.");
  process.exit(0);
}
const locale = /localhost|127\.0\.0\.1/.test(url);
const sql = postgres(url, { ssl: locale ? false : "require", max: 1, onnotice: () => {} });
const file = (n) => readFile(new URL(`../db/${n}`, import.meta.url), "utf8");

try {
  await sql.unsafe(await file("schema.sql"));
  const [{ n }] = await sql`select count(*)::int as n from operatori`;
  if (n === 0 && process.env.EFFE_SENZA_DEMO !== "1") {
    await sql.unsafe(await file("seed.sql"));
    await sql.unsafe(await file("demo.sql"));
    console.log("db-setup: tabelle create e dati di esempio caricati (admin/admin, proto1/proto1, felice/felice, mario/mario, anna/anna, report/report).");
  } else if (n === 0) {
    const bcrypt = (await import("bcryptjs")).default;
    const pw = process.env.EFFE_PASSWORD_ADMIN || "admin";
    await sql`insert into configurazione (id, ente, ente_sigla) values (1, 'Il mio ente', 'EN') on conflict do nothing`;
    await sql`insert into operatori (ruolo, nome, cognome, login, password) values (0, 'Amministratore', '', 'admin', ${bcrypt.hashSync(pw, 10)})`;
    console.log("db-setup: tabelle create, database vuoto con il solo amministratore (admin).");
  } else {
    console.log("db-setup: tabelle verificate, dati esistenti lasciati com'erano.");
  }
} catch (e) {
  console.error("db-setup: errore", e.message);
  process.exitCode = 1;
} finally {
  await sql.end();
}
