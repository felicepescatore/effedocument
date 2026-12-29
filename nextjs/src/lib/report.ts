import "server-only";
import { sql } from "./db";
import { MODALITA_RICEZIONE, STATO, dataIt, protocolloCompleto } from "./dominio";
import { sigla } from "./dati";

// I report della versione PHP: tre gruppi (tutti, evasi, inevasi) e, per ciascuno, i suoi tipi.
export const GRUPPI = ["Tutti i documenti", "Documenti evasi", "Documenti inevasi"] as const;
export const TIPI_REPORT: string[][] = [
  ["Storico", "Richieste evase e inevase", "Assegnazione", "Servizi", "Modalità di ricezione, evase e inevase"],
  ["Tempistica delle richieste evase", "Servizi, richieste evase", "Servizi, tempistica delle richieste evase", "Modalità di ricezione, richieste evase"],
  ["Tempistica delle richieste inevase", "Servizi, richieste inevase", "Servizi, tempistica delle richieste inevase", "Modalità di ricezione, richieste inevase"],
];

export type FiltriReport = { gruppo: number; tipo: number; ufficio?: number; modalita?: number; protocollo?: number; tipologia?: number; servizio?: number; da?: string; a?: string };
export type Sezione = { titolo?: string; colonne: string[]; righe: (string | number)[][]; totale?: (string | number)[] };
export type Report = { titolo: string; filtri: string; sezioni: Sezione[]; generato: string };

type Doc = {
  id: number; protocollo: number; id_ufficio: number | null; id_servizio: number; modalita_ricezione: number; data: string;
  utente: string | null; servizio: string; tipologia: string | null; stato: number;
  d_lavorazione: string | null; d_predisposto: string | null; d_validato: string | null; d_evaso: string | null;
};

const FASCE = ["oltre 15 giorni", "da 11 a 15 giorni", "da 6 a 10 giorni", "fino a 5 giorni"];
const giorni = (da: string, a: string) => Math.round((Date.parse(a) - Date.parse(da)) / 86_400_000);
const fascia = (g: number) => (g > 15 ? 0 : g >= 11 ? 1 : g >= 6 ? 2 : 3);
const pct = (n: number, tot: number) => (tot ? `${Math.round((n / tot) * 100)}%` : "0%");

export async function generaReport(f: FiltriReport): Promise<Report> {
  const s = await sigla();
  const uffici = await sql<{ id: number; nome: string }[]>`select id, nome from uffici where abilitato ${f.ufficio ? sql`and id = ${f.ufficio}` : sql``} order by nome`;
  const docs = await sql<Doc[]>`
    select d.id, d.protocollo, d.id_ufficio, d.id_servizio, d.modalita_ricezione, d.data,
      nullif(trim(coalesce(u.nome,'') || ' ' || coalesce(u.cognome,'')), '') utente, s.nome servizio, t.nome tipologia,
      (select stato from assegnazioni a where a.id_documento = d.id order by a.id desc limit 1) stato,
      (select min(data)::text from assegnazioni a where a.id_documento = d.id and a.stato = ${STATO.LAVORAZIONE}) d_lavorazione,
      (select min(data)::text from assegnazioni a where a.id_documento = d.id and a.stato = ${STATO.PREDISPOSTO}) d_predisposto,
      (select min(data)::text from assegnazioni a where a.id_documento = d.id and a.stato = ${STATO.VALIDATO}) d_validato,
      (select min(data)::text from assegnazioni a where a.id_documento = d.id and a.stato = ${STATO.EVASO}) d_evaso
    from documenti d join servizi s on s.id = d.id_servizio left join servizi t on t.id = s.id_padre left join utenti u on u.id = d.id_utente
    where d.id_ufficio in ${sql(uffici.length ? uffici.map((u) => u.id) : [0])}
      ${f.modalita !== undefined ? sql`and d.modalita_ricezione = ${f.modalita}` : sql``}
      ${f.protocollo !== undefined ? sql`and d.protocollo_tipo = ${f.protocollo}` : sql``}
      ${f.servizio ? sql`and d.id_servizio = ${f.servizio}` : f.tipologia ? sql`and s.id_padre = ${f.tipologia}` : sql``}
      ${f.da ? sql`and d.data >= ${f.da}` : sql``}
      ${f.a ? sql`and d.data <= ${f.a}` : sql``}
    order by d.id_ufficio, d.protocollo desc`;
  const servizi = await sql<{ id: number; nome: string }[]>`select s.id, s.nome from servizi s where s.abilitato and s.id_padre is not null order by s.nome`;

  const oggi = new Date().toISOString().slice(0, 10);
  const evaso = (d: Doc) => d.stato === STATO.EVASO;
  // insieme di partenza secondo il gruppo
  const base = f.gruppo === 1 ? docs.filter(evaso) : f.gruppo === 2 ? docs.filter((d) => !evaso(d)) : docs;
  const perUfficio = (u: { id: number }, l = base) => l.filter((d) => d.id_ufficio === u.id);
  const colUffici = uffici.flatMap((u) => [u.nome, `${u.nome} (%)`]);
  const durata = (d: Doc) => (evaso(d) ? giorni(d.data, d.d_evaso ?? d.data) : giorni(d.data, oggi));

  /** tabella con una riga per categoria e, per ogni ufficio, numero e percentuale */
  const perCategorie = (categorie: string[], appartiene: (d: Doc, i: number) => boolean, l = base): Sezione => {
    const righe = categorie.map((c, i) => [c, ...uffici.flatMap((u) => { const tot = perUfficio(u, l).length; const n = perUfficio(u, l).filter((d) => appartiene(d, i)).length; return [n, pct(n, tot)]; })]);
    const totale = ["Totale", ...uffici.flatMap((u) => [perUfficio(u, l).length, "100%"])];
    return { colonne: ["", ...colUffici], righe, totale };
  };

  const sezioni: Sezione[] = [];
  const k = `${f.gruppo}-${f.tipo}`;
  if (k === "0-0") {
    for (const u of uffici) {
      sezioni.push({
        titolo: u.nome,
        colonne: ["Protocollo", "Richiedente", "Tipologia", "Servizio", "Ricezione", "Pervenuto", "Presa in carico", "Predisposto", "Validato", "Evaso"],
        righe: perUfficio(u).map((d) => [protocolloCompleto(s, d.protocollo), d.utente ?? "", d.tipologia ?? "", d.servizio, MODALITA_RICEZIONE[d.modalita_ricezione] ?? "",
          dataIt(d.data), dataIt(d.d_lavorazione), dataIt(d.d_predisposto), dataIt(d.d_validato), dataIt(d.d_evaso)]),
      });
    }
  } else if (k === "0-1") sezioni.push(perCategorie(["Evase", "Inevase"], (d, i) => (i === 0 ? evaso(d) : !evaso(d))));
  else if (k === "0-2") sezioni.push(perCategorie(["Assegnate", "Non assegnate"], (d, i) => (i === 0 ? d.stato !== STATO.ASSEGNAZIONE : d.stato === STATO.ASSEGNAZIONE)));
  else if (f.tipo === 1 || k === "0-3") sezioni.push(perCategorie(servizi.map((x) => x.nome), (d, i) => d.id_servizio === servizi[i].id));
  else if (k === "0-4") {
    sezioni.push({ titolo: "Evase", ...perCategorie([...MODALITA_RICEZIONE], (d, i) => d.modalita_ricezione === i, docs.filter(evaso)) });
    sezioni.push({ titolo: "Inevase", ...perCategorie([...MODALITA_RICEZIONE], (d, i) => d.modalita_ricezione === i, docs.filter((d) => !evaso(d))) });
  } else if (f.tipo === 0) sezioni.push(perCategorie(FASCE, (d, i) => fascia(durata(d)) === i));
  else if (f.tipo === 2) {
    const righe = servizi.map((x) => { const l = base.filter((d) => d.id_servizio === x.id); return [x.nome, ...FASCE.map((_, i) => l.filter((d) => fascia(durata(d)) === i).length), l.length]; }).filter((r) => r[r.length - 1] !== 0);
    sezioni.push({ colonne: ["Servizio", ...FASCE, "Totale"], righe, totale: ["Totale", ...FASCE.map((_, i) => base.filter((d) => fascia(durata(d)) === i).length), base.length] });
  } else if (f.tipo === 3) sezioni.push(perCategorie([...MODALITA_RICEZIONE], (d, i) => d.modalita_ricezione === i));

  const parti: string[] = [];
  if (f.da || f.a) parti.push(`dal ${f.da ? dataIt(f.da) : "inizio"} al ${f.a ? dataIt(f.a) : oggi.split("-").reverse().join("/")}`);
  if (f.protocollo !== undefined) parti.push(f.protocollo ? "protocollo in uscita" : "protocollo in ingresso");
  if (f.modalita !== undefined) parti.push(`ricevuti via ${MODALITA_RICEZIONE[f.modalita]}`);
  if (f.ufficio) parti.push(`ufficio ${uffici[0]?.nome ?? ""}`);
  return { titolo: TIPI_REPORT[f.gruppo]?.[f.tipo] ?? "Report", filtri: parti.join(", ") || "tutti i documenti", sezioni, generato: dataIt(oggi) };
}
