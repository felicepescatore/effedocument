// Regole del dominio, identiche alla versione PHP (common/core/core.php).

export const STATI = ["assegnazione", "assegnato", "lavorazione", "predisposto", "validato", "autorizzato", "evaso"] as const;
export const STATO = { ASSEGNAZIONE: 0, ASSEGNATO: 1, LAVORAZIONE: 2, PREDISPOSTO: 3, VALIDATO: 4, AUTORIZZATO: 5, EVASO: 6 } as const;

// il 4 era il "visualizzatore report": i report ora li vedono amministratore e supervisore
export const RUOLI = ["amministratore", "responsabile servizio", "collaboratore servizio", "protocollatore", "supervisore", "supervisore"] as const;
export const RUOLO = { AMMINISTRATORE: 0, RESPONSABILE: 1, COLLABORATORE: 2, PROTOCOLLATORE: 3, SUPERVISORE: 5 } as const;
/** I ruoli che si possono assegnare, nell'ordine in cui si mostrano. */
export const RUOLI_ATTIVI = [RUOLO.AMMINISTRATORE, RUOLO.RESPONSABILE, RUOLO.COLLABORATORE, RUOLO.PROTOCOLLATORE, RUOLO.SUPERVISORE] as const;

export const WORKFLOW = ["semplice", "avanzato"] as const;
export const WF = { SEMPLICE: 0, AVANZATO: 1 } as const;

export const PRIORITA = ["bassa", "normale", "urgente", "critica"] as const;
/** giorni dalla protocollazione oltre i quali la priorita' sale */
export const SOGLIE_PRIORITA = [5, 10, 15] as const;

export const MODALITA_RICEZIONE = ["Web", "E-mail", "PEC", "Posta ordinaria", "Posta raccomandata"] as const;
export const TIPO_PROTOCOLLO = ["ingresso", "uscita"] as const;
export const EXTRA = { AVVISO: 0, FAQ: 1 } as const;

export const MAX_ALLEGATO = 3_000_000;

// Stati in cui puo' intervenire ciascuno
const STATI_ASSEGNATARIO: number[] = [STATO.ASSEGNATO, STATO.LAVORAZIONE, STATO.VALIDATO, STATO.AUTORIZZATO];
const STATI_RESPONSABILE: number[] = [STATO.ASSEGNAZIONE, STATO.PREDISPOSTO];
const STATI_SUPERVISORE: number[] = [STATO.VALIDATO];

/** Priorita' calcolata dall'eta' del documento (0 bassa ... 3 critica). */
export function priorita(data: Date | string, oggi = new Date()): number {
  const d = typeof data === "string" ? new Date(data + "T00:00:00") : data;
  const giorni = Math.floor((startOfDay(oggi).getTime() - startOfDay(d).getTime()) / 86_400_000);
  if (giorni < SOGLIE_PRIORITA[0]) return 0;
  if (giorni < SOGLIE_PRIORITA[1]) return 1;
  if (giorni < SOGLIE_PRIORITA[2]) return 2;
  return 3;
}
function startOfDay(d: Date) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }

/** Stato successivo nel workflow (nel semplice da validato si passa a evaso). */
export function prossimoStato(workflow: number, stato: number): number {
  if (workflow === WF.SEMPLICE && stato === STATO.VALIDATO) return STATO.EVASO;
  if (stato >= 0 && stato < STATI.length - 1) return stato + 1;
  return -1;
}

/** Stati tra cui scegliere quando si avanza: dove il workflow prevede un ritorno, sono due. */
export function sceltePossibili(workflow: number, stato: number): number[] {
  if (stato === STATO.PREDISPOSTO) return [STATO.VALIDATO, STATO.LAVORAZIONE];
  if (stato === STATO.VALIDATO && workflow === WF.AVANZATO) return [STATO.AUTORIZZATO, STATO.PREDISPOSTO];
  const p = prossimoStato(workflow, stato);
  return p === -1 ? [] : [p];
}

/** Chi puo' far avanzare lo stato (canModifyStato nella versione PHP). */
export function puoAvanzare(op: { id: number; ruolo: number }, workflow: number, stato: number, idAssegnatario: number | null): boolean {
  if (stato === STATO.VALIDATO && workflow === WF.AVANZATO) {
    return op.ruolo === RUOLO.SUPERVISORE && STATI_SUPERVISORE.includes(stato);
  }
  if (idAssegnatario === op.id && STATI_ASSEGNATARIO.includes(stato)) return true;
  if (op.ruolo === RUOLO.RESPONSABILE && STATI_RESPONSABILE.includes(stato)) return true;
  return false;
}

/** La risposta al richiedente si invia quando la risposta e' approvata. */
export function rispostaInviabile(workflow: number, stato: number): boolean {
  return (stato === STATO.VALIDATO && workflow === WF.SEMPLICE) || (stato === STATO.AUTORIZZATO && workflow === WF.AVANZATO);
}

/**
 * Numero di protocollo da mostrare: sigla, progressivo e anno, ad esempio VF17/2026.
 * La numerazione e' unica per ingresso e uscita e riparte da 1 ogni anno.
 */
export function protocolloCompleto(sigla: string, numero: number | string, data?: Date | string | number | null) {
  const anno = typeof data === "number" ? data : data ? new Date(typeof data === "string" && data.length === 10 ? data + "T00:00:00" : data).getFullYear() : null;
  return anno ? `${sigla}${numero}/${anno}` : `${sigla}${numero}`;
}

export function dataIt(d: Date | string | null | undefined): string {
  if (!d) return "";
  const x = typeof d === "string" ? new Date(d.length === 10 ? d + "T00:00:00" : d) : d;
  if (isNaN(x.getTime())) return "";
  return `${String(x.getDate()).padStart(2, "0")}/${String(x.getMonth() + 1).padStart(2, "0")}/${x.getFullYear()}`;
}

/** Da gg/mm/aaaa (o aaaa-mm-gg) a aaaa-mm-gg; null se non valida. */
export function dataIso(s: string | null | undefined): string | null {
  if (!s) return null;
  const t = s.trim();
  let m = t.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) return t;
  m = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) return null;
  const iso = `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  return isNaN(new Date(iso + "T00:00:00").getTime()) ? null : iso;
}

export const maiuscola = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

// ---- cosa puo' fare un operatore su un documento (come nell'elenco della versione PHP) ----
type Op = { id: number; ruolo: number };
type Doc = { stato: number; workflow: number; id_assegnatario: number | null };

export const puoCambiareServizio = (op: Op, d: Doc) =>
  (op.ruolo === RUOLO.RESPONSABILE && d.stato === STATO.ASSEGNATO && d.id_assegnatario === op.id) ||
  (op.ruolo === RUOLO.PROTOCOLLATORE && d.stato === STATO.ASSEGNAZIONE);

export const vedeOperatore = (ruolo: number) => ruolo === RUOLO.RESPONSABILE || ruolo === RUOLO.PROTOCOLLATORE || ruolo === RUOLO.SUPERVISORE;

export const puoCambiareAssegnatario = (op: Op, d: Doc) =>
  vedeOperatore(op.ruolo) && d.id_assegnatario === op.id && d.stato <= STATO.ASSEGNATO;

export const puoRispondere = (op: Op, d: Doc) => op.ruolo !== RUOLO.PROTOCOLLATORE && rispostaInviabile(d.workflow, d.stato);
