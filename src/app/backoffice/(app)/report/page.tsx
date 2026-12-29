import type { Metadata } from "next";
import { richiediRuolo } from "@/lib/sessione";
import { sql } from "@/lib/db";
import { RUOLO, MODALITA_RICEZIONE } from "@/lib/dominio";
import { serviziAttivi, tipologie } from "@/lib/dati";
import { GRUPPI, TIPI_REPORT, generaReport } from "@/lib/report";
import { leggiFiltriReport } from "@/lib/filtriReport";
import { Testata, Messaggio } from "@/components/Pagina";
import { Icona } from "@/components/icone";
import { SceltaReport } from "./SceltaReport";

export const metadata: Metadata = { title: "Report" };

type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function Report({ searchParams }: { searchParams: SP }) {
  await richiediRuolo(RUOLO.REPORT);
  const sp = await searchParams;
  const f = leggiFiltriReport(sp);
  const [uffici, tip, serv] = await Promise.all([sql<{ id: number; nome: string }[]>`select id, nome from uffici where abilitato order by nome`, tipologie(), serviziAttivi()]);
  const valido = f && TIPI_REPORT[f.gruppo]?.[f.tipo] !== undefined;
  const report = valido ? await generaReport(f) : null;
  const qs = new URLSearchParams(Object.entries(sp).flatMap(([k, v]) => (typeof v === "string" ? [[k, v]] : []))).toString();

  return (
    <>
      <Testata titolo="Report" />
      <div className="contenuto">
        <section className="pannello">
          <h2>Scegli il report</h2>
          <form method="get">
            <SceltaReport gruppi={[...GRUPPI]} tipi={TIPI_REPORT} gruppo={f?.gruppo ?? 0} tipo={f?.tipo ?? 0} />
            <div className="campi-3">
              <div className="campo"><label htmlFor="ufficio">Ufficio</label>
                <select id="ufficio" name="ufficio" defaultValue={f?.ufficio ?? -1}><option value={-1}>Tutti gli uffici attivi</option>{uffici.map((u) => <option key={u.id} value={u.id}>{u.nome}</option>)}</select></div>
              <div className="campo"><label htmlFor="protocollo">Protocollo</label>
                <select id="protocollo" name="protocollo" defaultValue={f?.protocollo ?? -1}><option value={-1}>Ingresso e uscita</option><option value={0}>Ingresso</option><option value={1}>Uscita</option></select></div>
              <div className="campo"><label htmlFor="modalita">Modalità di ricezione</label>
                <select id="modalita" name="modalita" defaultValue={f?.modalita ?? -1}><option value={-1}>Tutte</option>{MODALITA_RICEZIONE.map((m, i) => <option key={m} value={i}>{m}</option>)}</select></div>
              <div className="campo"><label htmlFor="tipologia">Tipologia</label>
                <select id="tipologia" name="tipologia" defaultValue={f?.tipologia ?? -1}><option value={-1}>Tutte</option>{tip.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}</select></div>
              <div className="campo"><label htmlFor="servizio">Servizio</label>
                <select id="servizio" name="servizio" defaultValue={f?.servizio ?? -1}><option value={-1}>Tutti</option>{serv.map((s) => <option key={s.id} value={s.id}>{s.nome} ({s.tipologia})</option>)}</select></div>
              <div className="campo"><span className="etichetta">Protocollati</span>
                <div style={{ display: "flex", gap: 8 }}>
                  <label className="nascosto" htmlFor="da">Dal</label><input id="da" name="da" type="date" defaultValue={f?.da} />
                  <label className="nascosto" htmlFor="a">Al</label><input id="a" name="a" type="date" defaultValue={f?.a} />
                </div></div>
            </div>
            <div className="piede-modulo">
              <a className="bottone secondario" href="/backoffice/report">Azzera</a>
              <button type="submit" className="primario"><Icona nome="grafico" />Genera il report</button>
            </div>
          </form>
        </section>

        {f && !valido && <Messaggio tipo="errore">Questo tipo di report non esiste: scegline uno dall&apos;elenco.</Messaggio>}
        {report && (
          <section className="pannello">
            <div className="dettaglio-testa">
              <h2 style={{ margin: 0 }}>{report.titolo}</h2>
              <span className="sotto">{report.filtri}, generato il {report.generato}</span>
              <span style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
                <a className="bottone secondario piccolo-btn" href={`/backoffice/esporta?formato=pdf&${qs}`}><Icona nome="scarica" />Esporta in PDF</a>
                <a className="bottone secondario piccolo-btn" href={`/backoffice/esporta?formato=xlsx&${qs}`}><Icona nome="scarica" />Esporta in Excel</a>
              </span>
            </div>
            {report.sezioni.map((s, i) => (
              <div key={i} className="gruppo-report">
                {s.titolo && <h3>{s.titolo}</h3>}
                <div className="scroll-tabella" tabIndex={0} role="region" aria-label="Tabella, scorrevole in orizzontale">
                  <table className="dati">
                    <thead><tr>{s.colonne.map((c, j) => <th key={j} scope="col" className={j > 0 && (typeof (s.righe[0] ?? s.totale)?.[j] === "number" || String((s.righe[0] ?? s.totale)?.[j]).endsWith("%")) ? "num" : ""}>{c || <span className="nascosto">Voce</span>}</th>)}</tr></thead>
                    <tbody>
                      {s.righe.length === 0 && <tr><td className="vuoto" colSpan={s.colonne.length}>Nessun documento.</td></tr>}
                      {s.righe.map((r, j) => <tr key={j}>{r.map((v, x) => x === 0 ? <td key={x}><strong>{v}</strong></td> : <td key={x} className={typeof v === "number" || String(v).endsWith("%") ? "num" : ""}>{v}</td>)}</tr>)}
                    </tbody>
                    {s.totale && <tfoot><tr>{s.totale.map((v, x) => <td key={x} className={x ? "num" : ""}>{v}</td>)}</tr></tfoot>}
                  </table>
                </div>
              </div>
            ))}
          </section>
        )}
      </div>
    </>
  );
}
