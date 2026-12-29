import "server-only";
import { cache } from "react";
import { databaseConfigurato, sql } from "./db";
import { improntaPassword } from "./password";
import { cancellaAllegatiOrfani } from "./file";
import { LOGIN_ESEMPIO, caricaDatiEsempio, cancellaDatiEsempio } from "./dati-esempio.mjs";

/** Ora (Europe/Rome) a cui ogni notte la demo torna ai dati di esempio. */
export const ORA_RIPRISTINO = 3;

/** Quante operazioni tiene il registro con la demo attiva: di base, minimo e massimo. */
export const REGISTRO_DEMO = 1000, REGISTRO_DEMO_MIN = 100, REGISTRO_DEMO_MAX = 100_000;

/** La modalita' demo e' attiva? Senza database, o se il database non risponde, no. */
export const demoAttiva = cache(async (): Promise<boolean> => {
  if (!databaseConfigurato) return false;
  try {
    const [r] = await sql<{ demo: boolean }[]>`select demo from configurazione where id = 1`;
    return Boolean(r?.demo);
  } catch {
    return false;
  }
});

/** Gli operatori di prova: nella demo non possono cambiare la propria password. */
export async function operatoreDiProva(login: string): Promise<boolean> {
  return (await demoAttiva()) && LOGIN_ESEMPIO.includes(login.toLowerCase());
}

/** Toglie i dati di esempio (e quanto vi si e' aggiunto), li ricarica da capo e cancella i file rimasti senza documento. */
export async function ripristinaDemo(): Promise<void> {
  await cancellaDatiEsempio(sql);
  await caricaDatiEsempio(sql, improntaPassword);
  await sql`delete from tentativi`;
  await sql`update configurazione set demo_ripristino = now() where id = 1`;
  try {
    const righe = await sql<{ nome: string }[]>`
      select allegato as nome from documenti where allegato <> '' union select allegato from assegnazioni where allegato <> ''
      union select allegato from risposte where allegato <> ''`;
    await cancellaAllegatiOrfani(new Set(righe.map((r) => r.nome)));
  } catch (e) {
    console.error("pulizia degli allegati della demo non riuscita", e);
  }
}

/**
 * Ripristino notturno senza pianificazioni da configurare: la prima visita dopo le 3 (ora italiana)
 * se ne accorge e ripristina. L'aggiornamento della data fa da lucchetto: lo esegue una sola richiesta.
 */
export async function ripristinoSeServe(): Promise<void> {
  if (!(await demoAttiva())) return;
  try {
    const [vinta] = await sql`
      update configurazione set demo_ripristino = now()
      where id = 1 and demo and (demo_ripristino is null or demo_ripristino <
        ((date_trunc('day', (now() at time zone 'Europe/Rome') - make_interval(hours => ${ORA_RIPRISTINO})) + make_interval(hours => ${ORA_RIPRISTINO})) at time zone 'Europe/Rome'))
      returning id`;
    if (vinta) await ripristinaDemo();
  } catch (e) {
    console.error("ripristino della demo non riuscito", e);
  }
}
