// Test del primo amministratore (codice del proprietario).
// Servono un database PostgreSQL usa e getta: TUTTE le tabelle vengono cancellate.
//   TEST_DATABASE_URL=postgres://.../effe_test npm test
import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import postgres from "postgres";
import { Negato, NonValido, TroppiTentativi, entraComeProprietario, preparaCodice, sha, statoIniziale } from "../src/lib/proprietario";
import { verificaPassword } from "../src/lib/password";

const URL = process.env.TEST_DATABASE_URL;
if (!URL) throw new Error("Imposta TEST_DATABASE_URL con un database usa e getta.");
const sql = postgres(URL, { max: 4, onnotice: () => {} });
let ip = 0;
const nuovoIp = () => `10.0.0.${++ip}`; // ogni test parte senza tentativi
const dati = (login = "felice", password = "una-password-lunga") => ({ nome: "Felice", cognome: "Pescatore", login, password });
const codiceNelDb = async () => (await sql<{ codice: string }[]>`select codice from public.codice_proprietario`)[0]?.codice;

before(async () => {
  await sql.unsafe("drop schema public cascade; create schema public;");
  await sql.unsafe(await readFile(new globalThis.URL("../db/schema.sql", import.meta.url), "utf8"));
});
beforeEach(async () => {
  await sql`truncate operatori, sessioni, tentativi, registro, public.codice_proprietario restart identity cascade`;
});
after(() => sql.end());

test("senza un codice preparato non si entra, qualunque cosa si scriva", async () => {
  for (const c of ["", "AAAAA-BBBBB-CCCCC-DDDDD", "x".repeat(20)])
    await assert.rejects(entraComeProprietario(sql, c, dati(), nuovoIp()), Negato);
  assert.equal((await sql`select count(*)::int as n from operatori`)[0].n, 0);
});

test("preparare il codice non lo restituisce e lo scrive nel formato giusto", async () => {
  const r = await preparaCodice(sql, nuovoIp());
  assert.equal(r, undefined);
  assert.match(await codiceNelDb(), /^[A-HJ-NP-Z2-9]{5}(-[A-HJ-NP-Z2-9]{5}){3}$/);
});

test("due preparazioni di seguito lasciano lo stesso codice; dopo la scadenza ne nasce uno diverso", async () => {
  const da = nuovoIp();
  await preparaCodice(sql, da);
  const primo = await codiceNelDb();
  await sql`update public.codice_proprietario set valido_fino = now() + interval '5 minutes'`;
  await preparaCodice(sql, da);
  assert.equal(await codiceNelDb(), primo);
  const [{ resta }] = await sql`select valido_fino > now() + interval '55 minutes' as resta from public.codice_proprietario`;
  assert.ok(resta, "l'ora riparte");
  await sql`update public.codice_proprietario set valido_fino = now() - interval '1 second'`;
  await preparaCodice(sql, da);
  assert.notEqual(await codiceNelDb(), primo);
});

test("codice sbagliato o scaduto rifiutato; password corta rifiutata senza consumare il codice", async () => {
  const da = nuovoIp();
  await preparaCodice(sql, da);
  const c = await codiceNelDb();
  await assert.rejects(entraComeProprietario(sql, "AAAAA-AAAAA-AAAAA-AAAAA", dati(), da), Negato);
  await assert.rejects(entraComeProprietario(sql, c, dati("felice", "corta"), da), NonValido);
  assert.equal(await codiceNelDb(), c, "il codice resta valido");
  await sql`update public.codice_proprietario set valido_fino = now() - interval '1 second'`;
  await assert.rejects(entraComeProprietario(sql, c, dati(), da), Negato);
});

test("il codice funziona in minuscolo e con spazi al posto dei trattini", async () => {
  const da = nuovoIp();
  await preparaCodice(sql, da);
  const c = (await codiceNelDb()).toLowerCase().replaceAll("-", " ");
  const segreto = await entraComeProprietario(sql, c, dati(), da);
  assert.ok(segreto.length > 20);
});

test("dopo l'uso il codice sparisce e non si riusa, nemmeno con due richieste insieme", async () => {
  const da = nuovoIp();
  await preparaCodice(sql, da);
  const c = await codiceNelDb();
  const esiti = await Promise.allSettled([entraComeProprietario(sql, c, dati("primo"), da), entraComeProprietario(sql, c, dati("secondo"), da)]);
  assert.equal(esiti.filter((e) => e.status === "fulfilled").length, 1);
  assert.ok(esiti.some((e) => e.status === "rejected" && e.reason instanceof Negato));
  assert.equal(await codiceNelDb(), undefined);
  assert.equal((await sql`select count(*)::int as n from operatori`)[0].n, 1);
  await assert.rejects(entraComeProprietario(sql, c, dati("terzo"), da), Negato);
});

test("l'utente creato e' un amministratore attivo con la sessione aperta", async () => {
  const da = nuovoIp();
  await preparaCodice(sql, da);
  const segreto = await entraComeProprietario(sql, await codiceNelDb(), dati("Felice.P"), da);
  const [o] = await sql`select id, ruolo, abilitato, login, password from operatori`;
  assert.equal(o.ruolo, 0);
  assert.equal(o.abilitato, true);
  assert.equal(o.login, "felice.p");
  assert.ok(await verificaPassword("una-password-lunga", o.password));
  assert.ok(!o.password.includes("una-password-lunga"));
  const [s] = await sql`select id_operatore from sessioni where hash = ${sha(segreto)} and scade > now()`;
  assert.equal(s.id_operatore, o.id);
  assert.equal((await sql`select count(*)::int as n from sessioni where hash = ${segreto}`)[0].n, 0, "nel database solo l'impronta");
});

test("con un nome utente esistente cambia la password, si riattiva, chiude le sessioni, nessun doppione", async () => {
  const [{ id }] = await sql`insert into operatori (login, nome, cognome, password, ruolo, abilitato) values ('felice', 'F', 'P', 'x.y', 2, false) returning id`;
  await sql`insert into sessioni (hash, id_operatore, scade) values ('vecchia', ${id}, now() + interval '1 hour')`;
  const da = nuovoIp();
  await preparaCodice(sql, da);
  const segreto = await entraComeProprietario(sql, await codiceNelDb(), dati("felice", "nuova-password-lunga"), da);
  const ops = await sql`select id, ruolo, abilitato, password from operatori`;
  assert.equal(ops.length, 1);
  assert.equal(ops[0].id, id);
  assert.equal(ops[0].ruolo, 0);
  assert.equal(ops[0].abilitato, true);
  assert.ok(await verificaPassword("nuova-password-lunga", ops[0].password));
  const sessioni = await sql`select hash from sessioni where id_operatore = ${id}`;
  assert.deepEqual(sessioni.map((s) => s.hash), [sha(segreto)]);
});

test("dopo 10 tentativi falliti anche il codice giusto e' fermato", async () => {
  const da = nuovoIp();
  await preparaCodice(sql, da);
  const c = await codiceNelDb();
  for (let i = 0; i < 10; i++) await assert.rejects(entraComeProprietario(sql, "sbagliato", dati(), da), Negato);
  await assert.rejects(entraComeProprietario(sql, c, dati(), da), TroppiTentativi);
  assert.equal((await sql`select count(*)::int as n from operatori`)[0].n, 0);
  // un altro indirizzo non e' fermato
  await assert.ok(await entraComeProprietario(sql, c, dati(), nuovoIp()));
});

test("anche le richieste di un nuovo codice hanno il limite", async () => {
  const da = nuovoIp();
  for (let i = 0; i < 10; i++) await preparaCodice(sql, da);
  await assert.rejects(preparaCodice(sql, da), TroppiTentativi);
});

test("se il database non risponde non compare mai la creazione del primo utente", async () => {
  const spento = postgres("postgres://effe:effe@127.0.0.1:1/nessuno", { connect_timeout: 2, max: 1 });
  assert.equal(await statoIniziale(spento), "riprova");
  await spento.end({ timeout: 0 });
  assert.equal(await statoIniziale(null), "non-attiva");
  assert.equal(await statoIniziale(sql), "primo-utente");
  await sql`insert into operatori (login, ruolo, password) values ('qualcuno', 2, 'x.y')`;
  assert.equal(await statoIniziale(sql), "accesso");
});
