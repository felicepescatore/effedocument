import type { Metadata } from "next";
import Link from "next/link";
import { richiediRuolo, RUOLI_DOCUMENTI } from "@/lib/sessione";
import { elencoDocumenti, operatoriFiltro, PER_PAGINA, serviziAttivi, sigla, tipologie, nomeOperatore } from "@/lib/dati";
import { PRIORITA, RUOLO, maiuscola } from "@/lib/dominio";
import { intero } from "@/lib/param";
import { Testata, Messaggio } from "@/components/Pagina";
import { FiltriAuto } from "@/components/FiltriAuto";
import { TabellaDocumenti } from "@/components/TabellaDocumenti";
import { Icona } from "@/components/icone";

export const metadata: Metadata = { title: "Documenti" };

type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function Documenti({ searchParams }: { searchParams: SP }) {
  const op = await richiediRuolo(...RUOLI_DOCUMENTI);
  const sp = await searchParams;
  const q = (typeof sp.q === "string" ? sp.q : "").trim().slice(0, 100) || undefined;
  const f = { q, tipo: intero(sp.tipo), priorita: intero(sp.priorita), operatore: intero(sp.operatore), tipologia: intero(sp.tipologia), servizio: intero(sp.servizio) };
  if (op.ruolo !== RUOLO.PROTOCOLLATORE) { f.tipologia = undefined; f.servizio = undefined; }
  const pagina = Math.max(1, intero(sp.pagina) ?? 1);
  const [{ righe, totale }, s, tip, serv, ops] = await Promise.all([
    elencoDocumenti(op, f, pagina), sigla(),
    op.ruolo === RUOLO.PROTOCOLLATORE ? tipologie() : Promise.resolve([]),
    op.ruolo === RUOLO.PROTOCOLLATORE && f.tipologia !== undefined ? serviziAttivi(f.tipologia) : Promise.resolve([]),
    op.ruolo === RUOLO.RESPONSABILE || op.ruolo === RUOLO.PROTOCOLLATORE ? operatoriFiltro(op) : Promise.resolve([]),
  ]);
  const pagine = Math.max(1, Math.ceil(totale / PER_PAGINA));
  const link = (p: number) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(f)) if (v !== undefined) q.set(k, String(v));
    q.set("pagina", String(p));
    return `?${q}`;
  };
  const filtrato = Object.values(f).some((v) => v !== undefined);

  return (
    <>
      <Testata titolo="Documenti" azioni={op.ruolo === RUOLO.PROTOCOLLATORE ? (
        <>
          <Link className="bottone" href="/backoffice/protocollo/ingresso"><Icona nome="entrata" />Protocolla in ingresso</Link>
          <Link className="bottone secondario" href="/backoffice/protocollo/uscita"><Icona nome="uscita" />Protocolla in uscita</Link>
        </>) : undefined} />
      <div className="contenuto">
        {sp.fatto === "1" && <Messaggio>Operazione registrata.</Messaggio>}
        {q && totale === 0 && <Messaggio tipo="info">Nessun documento trovato per «{q}» tra quelli che puoi vedere.</Messaggio>}
        <section className="pannello">
          <h2>Documenti di competenza</h2>
          <FiltriAuto>
            <span className="cerca-documenti">
              <Icona nome="cerca" />
              <label className="nascosto" htmlFor="q">Cerca</label>
              <input id="q" name="q" type="search" defaultValue={q ?? ""} placeholder={`Protocollo (${s || "VF"}17), oggetto o richiedente`} />
            </span>
            <Icona nome="filtro" />
            <label className="nascosto" htmlFor="tipo">Ingresso o uscita</label>
            <select id="tipo" name="tipo" defaultValue={f.tipo ?? -1}>
              <option value={-1}>Ingresso e uscita</option><option value={0}>Solo ingresso</option><option value={1}>Solo uscita</option>
            </select>
            {op.ruolo === RUOLO.PROTOCOLLATORE && (
              <>
                <label className="nascosto" htmlFor="tipologia">Tipologia</label>
                <select id="tipologia" name="tipologia" defaultValue={f.tipologia ?? -1}>
                  <option value={-1}>Tutte le tipologie</option>
                  {tip.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}
                </select>
                {f.tipologia !== undefined && (
                  <>
                    <label className="nascosto" htmlFor="servizio">Servizio</label>
                    <select id="servizio" name="servizio" defaultValue={f.servizio ?? -1}>
                      <option value={-1}>Tutti i servizi</option>
                      {serv.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}
                    </select>
                  </>
                )}
              </>
            )}
            <label className="nascosto" htmlFor="priorita">Priorità</label>
            <select id="priorita" name="priorita" defaultValue={f.priorita ?? -1}>
              <option value={-1}>Tutte le priorità</option>
              {PRIORITA.map((p, i) => <option key={p} value={i}>{maiuscola(p)}</option>)}
            </select>
            {ops.length > 0 && (
              <>
                <label className="nascosto" htmlFor="operatore">Operatore</label>
                <select id="operatore" name="operatore" defaultValue={f.operatore ?? -1}>
                  <option value={-1}>Tutti gli operatori</option>
                  {ops.map((o) => <option key={o.id} value={o.id}>{nomeOperatore(o)}</option>)}
                </select>
              </>
            )}
            {filtrato && <Link className="bottone secondario piccolo-btn" href="/backoffice/documenti">Azzera filtri</Link>}
          </FiltriAuto>
          <p className="legenda"><span className="l-crit">Critica, oltre 15 giorni</span><span className="l-high">Urgente, da 10 giorni</span><span className="l-low">Normale, da 5 giorni</span><span className="l-closed">Documento chiuso</span></p>
          <TabellaDocumenti righe={righe} op={op} sigla={s} />
          {pagine > 1 && (
            <nav className="paginazione" aria-label="Pagine">
              {pagina > 1 && <Link className="bottone secondario piccolo-btn" href={link(pagina - 1)}><Icona nome="freccia-sinistra" />Precedenti</Link>}
              <span>Pagina {pagina} di {pagine}, {totale} documenti</span>
              {pagina < pagine && <Link className="bottone secondario piccolo-btn" href={link(pagina + 1)}>Successivi<Icona nome="freccia-destra" /></Link>}
            </nav>
          )}
        </section>
      </div>
    </>
  );
}
