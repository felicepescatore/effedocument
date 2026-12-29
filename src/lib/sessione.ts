import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { sql } from "./db";
import { RUOLO } from "./dominio";
import { DURATA_SESSIONE_ORE, creaSessione, sha } from "./proprietario";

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

/** Operatore collegato: la sessione deve esistere, non essere scaduta e l'operatore essere attivo. */
export const operatoreCorrente = cache(async (): Promise<Operatore | null> => {
  const segreto = (await cookies()).get(NOME_COOKIE)?.value;
  if (!segreto || segreto.length > 100) return null;
  try {
    const [op] = await sql<Operatore[]>`
      select o.id, o.ruolo, o.login, o.nome, o.cognome, o.email
      from sessioni s join operatori o on o.id = s.id_operatore
      where s.hash = ${sha(segreto)} and s.scade > now() and o.abilitato`;
    return op ?? null;
  } catch {
    return null;
  }
});

/** Richiede un operatore collegato con uno dei ruoli indicati; altrimenti rimanda all'accesso. */
export async function richiediRuolo(...ruoli: number[]): Promise<Operatore> {
  const op = await operatoreCorrente();
  if (!op) redirect("/backoffice/accesso");
  if (ruoli.length && !ruoli.includes(op.ruolo)) redirect(paginaIniziale(op.ruolo));
  return op;
}

export function paginaIniziale(ruolo: number) {
  if (ruolo === RUOLO.AMMINISTRATORE) return "/backoffice/admin";
  if (ruolo === RUOLO.REPORT) return "/backoffice/report";
  return "/backoffice/documenti";
}

export const RUOLI_DOCUMENTI = [RUOLO.RESPONSABILE, RUOLO.COLLABORATORE, RUOLO.PROTOCOLLATORE, RUOLO.SUPERVISORE];
