// Primo amministratore dopo un'installazione da zero.
// Il proprietario dimostra di esserlo leggendo dal database un codice che il sito scrive e non mostra mai.
// Nessuna dipendenza da Next.js: la usano la pagina di accesso, l'indirizzo /api/proprietario e i test.
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import type { Sql } from "postgres";
import { MIN_PASSWORD, improntaPassword } from "./password";

export class Negato extends Error {}
export class TroppiTentativi extends Error {}
export class NonValido extends Error {}

export const LIMITE_TENTATIVI = 10;

/** Il recupero dell'accesso con il codice, quando ci sono gia' utenti, si apre solo con EFFE_RECUPERO=1. */
export const recuperoAbilitato = () => process.env.EFFE_RECUPERO === "1";
/** Minuti di inattivita' dopo cui una sessione scade, se la Configurazione non dice altro. */
export const MINUTI_SESSIONE = 10;
export const MINUTI_SESSIONE_MIN = 5, MINUTI_SESSIONE_MAX = 480;
/** La durata scelta in Configurazione, in SQL. */
export const minutiSessioneSql = (tx: Sql) => tx`make_interval(mins => coalesce((select sessione_minuti from configurazione where id = 1), ${MINUTI_SESSIONE}))`;
const LETTERE = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // 32: ogni byte ne sceglie una senza preferenze

export const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const semplice = (c: string) => c.toUpperCase().replace(/[^A-Z0-9]/g, "");
const uguali = (a: string, b: string) =>
  timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());

/** Conta il tentativo prima di provare: tante richieste insieme non aggirano il limite. */
export async function conta(sql: Sql, soggetto: string): Promise<string> {
  const chiave = sha(soggetto);
  await sql`delete from tentativi where quando < now() - interval '15 minutes'`;
  await sql.begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(4813, hashtext(${chiave}))`;
    const [{ n }] = await tx<{ n: number }[]>`select count(*)::int as n from tentativi where soggetto = ${chiave}`;
    if (n >= LIMITE_TENTATIVI) throw new TroppiTentativi();
    await tx`insert into tentativi (soggetto) values (${chiave})`;
  });
  return chiave;
}
export const azzera = (sql: Sql, chiave: string) => sql`delete from tentativi where soggetto = ${chiave}`;

/** Quale schermata mostrare nella pagina di accesso, se non c'e' gia' una sessione valida. */
export async function statoIniziale(sql: Sql | null, preparaTabelle?: () => Promise<void>): Promise<"non-attiva" | "riprova" | "primo-utente" | "accesso"> {
  if (!sql) return "non-attiva";
  try {
    if (preparaTabelle) await preparaTabelle();
    const [r] = await sql<{ si: boolean }[]>`select exists (select 1 from operatori) as si`;
    return r.si ? "accesso" : "primo-utente";
  } catch {
    return "riprova"; // mai la creazione del primo utente se il database non risponde
  }
}

/** Crea una sessione e restituisce il segreto da mettere nel cookie; nel database resta solo l'impronta. */
export async function creaSessione(tx: Sql, idOperatore: number): Promise<string> {
  const segreto = randomBytes(32).toString("base64url");
  await tx`insert into sessioni (hash, id_operatore, scade) values (${sha(segreto)}, ${idOperatore}, now() + ${minutiSessioneSql(tx)})`;
  return segreto;
}

/** Scrive il codice nel database. Non lo restituisce e non lo registra. */
export async function preparaCodice(sql: Sql, da: string): Promise<void> {
  await conta(sql, `prepara:${da}`);
  const codice = [...randomBytes(20)].map((b) => LETTERE[b % LETTERE.length]).join("").replace(/.{5}(?!$)/g, "$&-");
  await sql`
    insert into public.codice_proprietario as c (codice, valido_fino) values (${codice}, now() + interval '1 hour')
    on conflict (una) do update set
      codice = case when c.valido_fino > now() then c.codice else excluded.codice end,
      valido_fino = excluded.valido_fino`;
}

type Dati = { nome: unknown; cognome: unknown; login: unknown; password: unknown };

/**
 * Con il codice crea un amministratore o, se il nome utente c'e' gia', gli da' una nuova password,
 * lo riattiva e chiude le sue sessioni. Restituisce il segreto della nuova sessione.
 */
export async function entraComeProprietario(sql: Sql, codice: unknown, p: Dati, da: string): Promise<string> {
  const tentativo = await conta(sql, `codice:${da}`);
  const controlla = async (tx: Sql) => {
    const [trovato] = await tx<{ codice: string }[]>`select codice from public.codice_proprietario where valido_fino > now()`;
    if (!trovato || typeof codice !== "string" || codice.length > 100 || !uguali(semplice(codice), semplice(trovato.codice))) throw new Negato();
  };
  await controlla(sql); // prima di calcolare l'impronta, che costa tempo
  const nome = (v: unknown, cosa: string) => { if (typeof v !== "string" || !v.trim() || v.length > 60) throw new NonValido(cosa); return v.trim(); };
  const n = nome(p.nome, "nome"), c = nome(p.cognome, "cognome");
  const login = typeof p.login === "string" ? p.login.trim().toLowerCase() : "";
  if (!/^[a-z0-9][a-z0-9._@-]{2,39}$/.test(login)) throw new NonValido("nome utente");
  if (typeof p.password !== "string" || p.password.length < MIN_PASSWORD || p.password.length > 200) throw new NonValido("password");
  const impronta = await improntaPassword(p.password);

  const segreto = await sql.begin(async (tx) => {
    await tx`lock table public.codice_proprietario in exclusive mode`;
    await controlla(tx); // di nuovo, ora che nessun altro puo' usarlo
    await tx`delete from public.codice_proprietario`;
    const [esistente] = await tx<{ id: number }[]>`select id from operatori where lower(login) = ${login} for update`;
    let id: number;
    if (esistente) {
      id = esistente.id;
      await tx`update operatori set nome = ${n}, cognome = ${c}, password = ${impronta}, cambio_password = false, ruolo = 0, abilitato = true where id = ${id}`;
      await tx`delete from sessioni where id_operatore = ${id}`;
    } else {
      [{ id }] = await tx<{ id: number }[]>`insert into operatori (login, nome, cognome, password, ruolo) values (${login}, ${n}, ${c}, ${impronta}, 0) returning id`;
    }
    await tx`insert into registro (id_operatore, testo) values (${id}, ${esistente ? "password dell'amministratore reimpostata con il codice del proprietario" : "primo amministratore creato con il codice del proprietario"})`;
    return creaSessione(tx as unknown as Sql, id);
  });
  await azzera(sql, tentativo); // chi riesce riparte da zero
  return segreto;
}
