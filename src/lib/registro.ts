import "server-only";
import { sql } from "./db";

/**
 * Registro delle operazioni. Con la modalita' demo attiva tiene solo le righe piu' recenti
 * (quante, lo decide l'amministratore nella pagina Modalita' demo): il sito e' aperto a tutti.
 */
export async function registra(testo: string, idOperatore?: number | null) {
  try {
    await sql`insert into registro (id_operatore, testo) values (${idOperatore ?? null}, ${testo})`;
    await limitaRegistro();
  } catch { /* il registro non deve bloccare il lavoro */ }
}

/** Con la demo attiva cancella le righe oltre il limite, a partire dalle piu' vecchie. */
export async function limitaRegistro() {
  await sql`
    with c as (select demo, demo_registro from configurazione where id = 1)
    delete from registro where (select demo from c)
      and id <= (select id from registro order by id desc offset (select demo_registro from c) limit 1)`;
}
