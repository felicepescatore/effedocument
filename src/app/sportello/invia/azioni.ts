"use server";
import { redirect } from "next/navigation";
import { sql } from "@/lib/db";
import { controllaRichiedente, protocolla } from "@/lib/protocollo";
import { registra } from "@/lib/registro";
import { TroppiTentativi, conta } from "@/lib/proprietario";
import { indirizzoRete } from "@/lib/rete";

export type StatoInvio = { errore?: string; campi?: Record<string, string>; valori?: Record<string, string> };

/** Invio dallo sportello: protocollo in ingresso, ricevuto via web (docwizard3.php) */
export async function inviaRichiesta(_p: StatoInvio, form: FormData): Promise<StatoInvio> {
  const v = (k: string) => String(form.get(k) ?? "").trim();
  const valori = { nome: v("nome"), cognome: v("cognome"), email: v("email"), telefono: v("telefono"), oggetto: v("oggetto") };
  // campo trappola per i robot: un visitatore umano non lo vede e non lo compila
  if (v("sito_web")) return { errore: "Richiesta non valida.", valori };
  const campi = controllaRichiedente({ ...valori, allegato: form.get("allegato") });
  const idServizio = Number(v("servizio"));
  const [s] = Number.isInteger(idServizio)
    ? await sql<{ id_ufficio: number | null }[]>`select s.id_ufficio from servizi s join servizi t on t.id = s.id_padre where s.id = ${idServizio} and s.abilitato and t.abilitato` : [];
  if (!s) return { errore: "Il servizio scelto non è più disponibile: torna indietro e scegline un altro." };
  if (Object.keys(campi).length) return { errore: "Controlla i campi segnalati.", campi, valori };
  // al massimo 10 invii ogni 15 minuti dallo stesso indirizzo di rete
  try { await conta(sql, `sportello:${await indirizzoRete()}`); }
  catch (e) {
    if (e instanceof TroppiTentativi) return { errore: "Hai inviato molte richieste in poco tempo: riprova tra un quarto d'ora.", valori };
    throw e;
  }

  const esito = await protocolla({ tipo: 0, idServizio, idUfficio: s.id_ufficio, modalita: 0, ...valori, allegato: form.get("allegato") });
  if ("errore" in esito) return { errore: esito.errore, valori };
  await registra(`protocollo ${esito.etichetta} ricevuto dallo sportello online`);
  redirect(`/sportello/invia/ricevuta?n=${esito.numero}`);
}
