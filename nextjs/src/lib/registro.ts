import "server-only";
import { sql } from "./db";

/** Registro delle operazioni (nella versione PHP era il file di log). */
export async function registra(testo: string, idOperatore?: number | null) {
  try { await sql`insert into registro (id_operatore, testo) values (${idOperatore ?? null}, ${testo})`; } catch { /* il registro non deve bloccare il lavoro */ }
}
