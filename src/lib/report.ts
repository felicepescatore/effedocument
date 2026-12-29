import "server-only";
import { sql } from "./db";
import { MODALITA_RICEZIONE, STATI, STATO, TIPO_PROTOCOLLO, dataIt, protocolloCompleto } from "./dominio";
import { sigla } from "./dati";

/** I report: pochi, ognuno con i filtri qui sotto. */
export const REPORT = [
  { titolo: "Evase e inevase per servizio", testo: "Quante pratiche ha ogni servizio, quante sono chiuse e quante aperte." },
  { titolo: "Tempi di risposta", testo: "Per ogni servizio, in quanti giorni in media si chiudono le pratiche, da quanto aspettano quelle aperte e quante aspettano da troppo." },
  { titolo: "Modalità di ricezione", testo: "Da quali canali arrivano i documenti." },
  { titolo: "Elenco dei documenti", testo: "Un documento per riga, con le date di ogni passaggio: utile da esportare in Excel." },
] as const;
export const STATI_REPORT = ["Tutti i documenti", "Solo le pratiche chiuse", "Solo le pratiche aperte"] as const;

export type FiltriReport = { report: number; stato?: number; modalita?: number; protocollo?: number; tipologia?: number; servizio?: number; da?: string; a?: string };
export type Sezione = { titolo?: string; colonne: string[]; righe: (string | number)[][]; totale?: (string | number)[] };
export type Report = { titolo: string; filtri: string; sezioni: Sezione[]; generato: string };

type Doc = {
  protocollo: number; protocollo_tipo: number; data: string; id_servizio: number; modalita_ricezione: number;
  utente: string | null; servizio: string; tipologia: string | null; stato: number; d_lavorazione: string | null; d_evaso: string | null;
};

const giorni = (da: string, a: string) => Math.max(0, Math.round((Date.parse(a) - Date.parse(da)) / 86_400_000));
const pct = (n: number, tot: number) => (tot ? `${Math.round((n / tot) * 100)}%` : "—");
const media = (l: number[]) => (l.length ? Math.round((l.reduce((a, b) => a + b, 0) / l.length) * 10) / 10 : "—");

export async function generaReport(f: FiltriReport): Promise<Report> {
  const s = await sigla();
  const docs = await sql<Doc[]>`
    select d.protocollo, d.protocollo_tipo, d.data, d.id_servizio, d.modalita_ricezione,
      nullif(trim(coalesce(u.nome,'') || ' ' || coalesce(u.cognome,'')), '') utente, s.nome servizio, t.nome tipologia,
      (select stato from assegnazioni a where a.id_documento = d.id order by a.id desc limit 1) stato,
      (select min(data)::text from assegnazioni a where a.id_documento = d.id and a.stato = ${STATO.LAVORAZIONE}) d_lavorazione,
      (select min(data)::text from assegnazioni a where a.id_documento = d.id and a.stato = ${STATO.EVASO}) d_evaso
    from documenti d join servizi s on s.id = d.id_servizio left join servizi t on t.id = s.id_padre left join utenti u on u.id = d.id_utente
    where true
      ${f.modalita !== undefined ? sql`and d.modalita_ricezione = ${f.modalita}` : sql``}
      ${f.protocollo !== undefined ? sql`and d.protocollo_tipo = ${f.protocollo}` : sql``}
      ${f.servizio ? sql`and d.id_servizio = ${f.servizio}` : f.tipologia ? sql`and s.id_padre = ${f.tipologia}` : sql``}
      ${f.da ? sql`and d.data >= ${f.da}` : sql``}
      ${f.a ? sql`and d.data <= ${f.a}` : sql``}
    order by d.data desc, d.protocollo desc`;

  const oggi = new Date().toISOString().slice(0, 10);
  const chiusa = (d: Doc) => d.stato === STATO.EVASO;
  const base = f.stato === 1 ? docs.filter(chiusa) : f.stato === 2 ? docs.filter((d) => !chiusa(d)) : docs;
  // servizi presenti nei documenti, in ordine di nome
  const servizi = [...new Map(base.map((d) => [d.id_servizio, d.tipologia ? `${d.servizio} (${d.tipologia})` : d.servizio])).entries()].sort((a, b) => a[1].localeCompare(b[1]));
  const delServizio = (id: number) => base.filter((d) => d.id_servizio === id);

  const sezioni: Sezione[] = [];
  if (f.report === 0) {
    const riga = (nome: string, l: Doc[]) => { const c = l.filter(chiusa).length; return [nome, l.length, c, l.length - c, pct(c, l.length)]; };
    sezioni.push({ colonne: ["Servizio", "Totale", "Chiuse", "Aperte", "Chiuse (%)"], righe: servizi.map(([id, nome]) => riga(nome, delServizio(id))), totale: riga("Totale", base) });
  } else if (f.report === 1) {
    const riga = (nome: string, l: Doc[]) => {
      const chiuse = l.filter(chiusa), aperte = l.filter((d) => !chiusa(d));
      return [nome, chiuse.length, media(chiuse.map((d) => giorni(d.data, d.d_evaso ?? d.data))), aperte.length,
        media(aperte.map((d) => giorni(d.data, oggi))), aperte.filter((d) => giorni(d.data, oggi) > 15).length];
    };
    sezioni.push({ colonne: ["Servizio", "Chiuse", "Giorni per chiudere", "Aperte", "Giorni di attesa", "Aperte da oltre 15 giorni"],
      righe: servizi.map(([id, nome]) => riga(nome, delServizio(id))), totale: riga("Totale", base) });
  } else if (f.report === 2) {
    const riga = (nome: string, l: Doc[]) => { const c = l.filter(chiusa).length; return [nome, l.length, pct(l.length, base.length), c, l.length - c]; };
    sezioni.push({ colonne: ["Modalità", "Documenti", "Sul totale", "Chiuse", "Aperte"],
      righe: MODALITA_RICEZIONE.map((m, i) => riga(m, base.filter((d) => d.modalita_ricezione === i))).filter((r) => r[1] !== 0), totale: riga("Totale", base) });
  } else {
    sezioni.push({
      colonne: ["Protocollo", "Tipo", "Data", "Richiedente", "Servizio", "Ricezione", "Stato", "Presa in carico", "Chiusa", "Giorni"],
      righe: base.map((d) => [protocolloCompleto(s, d.protocollo, d.data), TIPO_PROTOCOLLO[d.protocollo_tipo] ?? "", dataIt(d.data), d.utente ?? "", d.servizio,
        MODALITA_RICEZIONE[d.modalita_ricezione] ?? "", STATI[d.stato] ?? "", dataIt(d.d_lavorazione), dataIt(d.d_evaso), giorni(d.data, d.d_evaso ?? oggi)]),
    });
  }

  const parti: string[] = [];
  if (f.stato) parti.push(f.stato === 1 ? "pratiche chiuse" : "pratiche aperte");
  if (f.da || f.a) parti.push(`dal ${f.da ? dataIt(f.da) : "inizio"} al ${f.a ? dataIt(f.a) : dataIt(oggi)}`);
  if (f.protocollo !== undefined) parti.push(`protocollo in ${TIPO_PROTOCOLLO[f.protocollo]}`);
  if (f.modalita !== undefined) parti.push(`ricevuti via ${MODALITA_RICEZIONE[f.modalita]}`);
  if (f.servizio || f.tipologia) parti.push(f.servizio ? `servizio ${base[0]?.servizio ?? ""}` : `tipologia ${base[0]?.tipologia ?? ""}`);
  return { titolo: REPORT[f.report]?.titolo ?? "Report", filtri: parti.join(", ") || "tutti i documenti", sezioni, generato: dataIt(oggi) };
}
