import "server-only";
import { sql } from "./db";
import { nuovoProtocollo, responsabileServizio, sigla } from "./dati";
import { STATO, MAX_ALLEGATO, protocolloCompleto } from "./dominio";
import { salvaAllegato } from "./file";

export type DatiProtocollo = {
  tipo: 0 | 1; idServizio: number; modalita: number;
  protocolloEsterno?: string; dataInvio?: string | null;
  nome: string; cognome: string; email: string; telefono: string; oggetto: string; allegato: FormDataEntryValue | null;
};

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Controlli comuni a sportello e back office. Restituisce i messaggi per campo. */
export function controllaRichiedente(d: { nome: string; cognome: string; email: string; oggetto: string; allegato: FormDataEntryValue | null }, nomeObbligatorio = true) {
  const errori: Record<string, string> = {};
  if (nomeObbligatorio && !d.nome) errori.nome = "Scrivi il nome.";
  if (!d.cognome) errori.cognome = nomeObbligatorio ? "Scrivi il cognome." : "Scrivi il cognome o la ragione sociale.";
  if (!EMAIL_RE.test(d.email)) errori.email = "Scrivi un indirizzo email valido, ad esempio nome@esempio.it.";
  if (d.oggetto.length < 10 || d.oggetto.length > 300) errori.oggetto = "L'oggetto deve avere da 10 a 300 caratteri.";
  if (d.allegato && typeof d.allegato !== "string" && d.allegato.size > MAX_ALLEGATO) errori.allegato = "L'allegato supera i 3 MB.";
  return errori;
}

/**
 * Registra un documento: richiedente (se nuovo), numero di protocollo, allegato e prima
 * assegnazione al responsabile del servizio (o "in assegnazione" se il servizio non ne ha).
 */
export async function protocolla(d: DatiProtocollo): Promise<{ id: number; numero: number; anno: number; etichetta: string } | { errore: string }> {
  const s = await sigla();
  // il nome del file porta il numero di protocollo: lo riserviamo dentro la transazione
  try {
    return await sql.begin(async (tx) => {
      const { n: numero, anno } = await nuovoProtocollo(tx);
      const etichetta = protocolloCompleto(s, numero, anno);
      // nel nome del file niente barra: VF17-2026_nome.pdf
      const all = await salvaAllegato(d.allegato, `${s}${numero}-${anno}`);
      if (all && "errore" in all) throw new ErroreUtente(all.errore);

      const [u] = await tx<{ id: number }[]>`
        insert into utenti (nome, cognome, email, telefono) values (${d.nome}, ${d.cognome}, ${d.email.toLowerCase()}, ${d.telefono})
        on conflict (email) do update set telefono = case when excluded.telefono <> '' then excluded.telefono else utenti.telefono end
        returning id`;
      const [doc] = await tx<{ id: number }[]>`
        insert into documenti (id_servizio, id_utente, protocollo_tipo, protocollo, modalita_ricezione, protocollo_esterno, data_invio, oggetto, allegato)
        values (${d.idServizio}, ${u.id}, ${d.tipo}, ${numero}, ${d.modalita}, ${d.protocolloEsterno ?? ""}, ${d.dataInvio ?? null}, ${d.oggetto}, ${all?.nome ?? ""})
        returning id`;
      const resp = await responsabileServizio(d.idServizio, tx);
      await tx`insert into assegnazioni (id_documento, id_operatore, stato) values (${doc.id}, ${resp}, ${resp === null ? STATO.ASSEGNAZIONE : STATO.ASSEGNATO})`;
      return { id: doc.id, numero, anno, etichetta };
    });
  } catch (e) {
    if (e instanceof ErroreUtente) return { errore: e.message };
    throw e;
  }
}

class ErroreUtente extends Error {}
