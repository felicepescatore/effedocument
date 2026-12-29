import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { sql } from "./db";
import { RUOLO } from "./dominio";
import { creaSessione, minutiSessioneSql, sha } from "./proprietario";
import { DASHBOARD, PAGINA_NUOVA_PASSWORD } from "./percorsi";
export { DASHBOARD, PAGINA_NUOVA_PASSWORD };

export const NOME_COOKIE = "effe_sessione";

export type Operatore = { id: number; ruolo: number; login: string; nome: string; cognome: string; email: string };

/**
 * Cookie HttpOnly, SameSite=Lax e, in produzione, Secure: contiene il segreto, il database solo la sua impronta.
 * E' un cookie di sessione del browser; la scadenza vera (dopo i minuti di inattivita' scelti in Configurazione)
 * la decide il database.
 */
export async function impostaCookie(segreto: string) {
  (await cookies()).set(NOME_COOKIE, segreto, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/",
  });
}

export async function apriSessione(idOperatore: number) {
  await sql`delete from sessioni where scade < now()`;
  await impostaCookie(await creaSessione(sql, idOperatore));
}

export async function chiudiSessione() {
  const c = await cookies();
  const segreto = c.get(NOME_COOKIE)?.value;
  if (segreto) await sql`delete from sessioni where hash = ${sha(segreto)}`.catch(() => {});
  c.delete(NOME_COOKIE);
}

/** Chiude tutte le sessioni di un operatore (per esempio quando cambia la password). */
export async function chiudiSessioniDi(idOperatore: number, tranneLaMia = false) {
  const segreto = tranneLaMia ? (await cookies()).get(NOME_COOKIE)?.value : undefined;
  await sql`delete from sessioni where id_operatore = ${idOperatore} ${segreto ? sql`and hash <> ${sha(segreto)}` : sql``}`;
}

/**
 * Sessione valida: deve esistere, non essere scaduta e l'operatore essere attivo.
 * Ogni richiesta la prolunga: scade dopo i minuti di inattivita' scelti in Configurazione.
 */
const sessione = cache(async (): Promise<(Operatore & { cambio_password: boolean }) | null> => {
  const segreto = (await cookies()).get(NOME_COOKIE)?.value;
  if (!segreto || segreto.length > 100) return null;
  try {
    const [op] = await sql<(Operatore & { cambio_password: boolean })[]>`
      with valida as (
        select s.hash, o.id, o.ruolo, o.login, o.nome, o.cognome, o.email, o.cambio_password
        from sessioni s join operatori o on o.id = s.id_operatore
        where s.hash = ${sha(segreto)} and s.scade > now() and o.abilitato
      ), rinnovata as (
        update sessioni set scade = now() + ${minutiSessioneSql(sql)} where hash in (select hash from valida)
      )
      select id, ruolo, login, nome, cognome, email, cambio_password from valida`;
    return op ?? null;
  } catch {
    return null;
  }
});

/** C'e' il cookie ma la sessione non vale piu': di solito perche' e' scaduta per inattivita'. */
export async function sessioneScaduta(): Promise<boolean> {
  return Boolean((await cookies()).get(NOME_COOKIE)?.value) && !(await sessione());
}

/** Operatore collegato. Chi ha una password temporanea non conta come collegato finché non la cambia. */
export const operatoreCorrente = cache(async (): Promise<Operatore | null> => {
  const s = await sessione();
  if (!s || s.cambio_password) return null;
  return { id: s.id, ruolo: s.ruolo, login: s.login, nome: s.nome, cognome: s.cognome, email: s.email };
});

/** Operatore collegato con una password temporanea, che deve sceglierne una nuova. */
export async function operatoreDaCompletare(): Promise<Operatore | null> {
  const s = await sessione();
  return s?.cambio_password ? s : null;
}

/** Richiede un operatore collegato con uno dei ruoli indicati; altrimenti rimanda all'accesso. */
export async function richiediRuolo(...ruoli: number[]): Promise<Operatore> {
  const op = await operatoreCorrente();
  if (!op) redirect((await operatoreDaCompletare()) ? PAGINA_NUOVA_PASSWORD : (await sessioneScaduta()) ? "/backoffice/accesso?scaduta=1" : "/backoffice/accesso");
  if (ruoli.length && !ruoli.includes(op.ruolo)) redirect(paginaIniziale(op.ruolo));
  return op;
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function paginaIniziale(_ruolo?: number) {
  return DASHBOARD;
}

export const RUOLI_DOCUMENTI = [RUOLO.RESPONSABILE, RUOLO.COLLABORATORE, RUOLO.PROTOCOLLATORE, RUOLO.SUPERVISORE];
