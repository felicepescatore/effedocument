import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { sql } from "./db";
import { RUOLO } from "./dominio";
import { DURATA_SESSIONE_ORE, creaSessione, sha } from "./proprietario";
import { DASHBOARD, PAGINA_NUOVA_PASSWORD } from "./percorsi";
export { DASHBOARD, PAGINA_NUOVA_PASSWORD };

export const NOME_COOKIE = "effe_sessione";

export type Operatore = { id: number; ruolo: number; login: string; nome: string; cognome: string; email: string };

/** Cookie HttpOnly, SameSite=Lax e, in produzione, Secure: contiene il segreto, il database solo la sua impronta. */
export async function impostaCookie(segreto: string) {
  (await cookies()).set(NOME_COOKIE, segreto, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: DURATA_SESSIONE_ORE * 3600,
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

/** Sessione valida: deve esistere, non essere scaduta e l'operatore essere attivo. */
const sessione = cache(async (): Promise<(Operatore & { cambio_password: boolean }) | null> => {
  const segreto = (await cookies()).get(NOME_COOKIE)?.value;
  if (!segreto || segreto.length > 100) return null;
  try {
    const [op] = await sql<(Operatore & { cambio_password: boolean })[]>`
      select o.id, o.ruolo, o.login, o.nome, o.cognome, o.email, o.cambio_password
      from sessioni s join operatori o on o.id = s.id_operatore
      where s.hash = ${sha(segreto)} and s.scade > now() and o.abilitato`;
    return op ?? null;
  } catch {
    return null;
  }
});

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
  if (!op) redirect((await operatoreDaCompletare()) ? PAGINA_NUOVA_PASSWORD : "/backoffice/accesso");
  if (ruoli.length && !ruoli.includes(op.ruolo)) redirect(paginaIniziale(op.ruolo));
  return op;
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function paginaIniziale(_ruolo?: number) {
  return DASHBOARD;
}

export const RUOLI_DOCUMENTI = [RUOLO.RESPONSABILE, RUOLO.COLLABORATORE, RUOLO.PROTOCOLLATORE, RUOLO.SUPERVISORE];
