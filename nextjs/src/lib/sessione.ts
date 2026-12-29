import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import { sql } from "./db";
import { RUOLO } from "./dominio";

const NOME_COOKIE = "effe_sessione";
const DURATA_ORE = 10;

function chiave() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 16) throw new Error("SESSION_SECRET mancante o troppo corta: impostala nelle variabili d'ambiente.");
  return new TextEncoder().encode(s);
}

export type Operatore = { id: number; ruolo: number; login: string; nome: string; cognome: string; email: string };

export async function apriSessione(idOperatore: number) {
  const token = await new SignJWT({ sub: String(idOperatore) })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${DURATA_ORE}h`)
    .sign(chiave());
  (await cookies()).set(NOME_COOKIE, token, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: DURATA_ORE * 3600,
  });
}

export async function chiudiSessione() {
  (await cookies()).delete(NOME_COOKIE);
}

/** Operatore collegato (ricontrollato sul database: se e' stato disattivato la sessione non vale piu'). */
export const operatoreCorrente = cache(async (): Promise<Operatore | null> => {
  const token = (await cookies()).get(NOME_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, chiave(), { algorithms: ["HS256"] });
    const id = Number(payload.sub);
    const [op] = await sql<Operatore[]>`select id, ruolo, login, nome, cognome, email from operatori where id = ${id} and abilitato`;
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
