// Impronta delle password: scrypt con sale casuale. Nessuna dipendenza da Next.js (si usa anche nei test e negli script).
import { randomBytes, randomInt, scrypt, timingSafeEqual } from "node:crypto";

export const MIN_PASSWORD = 12;
const PARAMETRI = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 2 ** 20 };

function deriva(password: string, sale: Buffer): Promise<Buffer> {
  return new Promise((ok, no) => scrypt(password.normalize("NFKC"), sale, 32, PARAMETRI, (e, k) => (e ? no(e) : ok(k))));
}

export async function improntaPassword(password: string): Promise<string> {
  const sale = randomBytes(16);
  return `${sale.toString("base64")}.${(await deriva(password, sale)).toString("base64")}`;
}

let finta: Promise<string> | null = null;

/** Confronto a tempo costante; con un'impronta assente fa comunque il calcolo, per non rivelare se l'utente esiste. */
export async function verificaPassword(password: string, impronta: string | null | undefined): Promise<boolean> {
  const valida = typeof impronta === "string" && /^[A-Za-z0-9+/=]+\.[A-Za-z0-9+/=]+$/.test(impronta);
  const usata = valida ? impronta! : await (finta ??= improntaPassword("password-che-non-esiste"));
  const [s, k] = usata.split(".");
  const atteso = Buffer.from(k, "base64");
  const calcolato = await deriva(password, Buffer.from(s, "base64"));
  return valida && atteso.length === calcolato.length && timingSafeEqual(atteso, calcolato);
}

/** Password temporanea leggibile: 16 simboli senza caratteri ambigui, a gruppi di 4 (80 bit). */
export function passwordTemporanea(): string {
  const simboli = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 16 }, () => simboli[randomInt(simboli.length)]).join("").replace(/.{4}(?!$)/g, "$&-");
}
