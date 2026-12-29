import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Icona, Protocollo, type NomeIcona } from "@/components/icone";
import { databaseConfigurato, sql } from "@/lib/db";
import { operatoreCorrente, paginaIniziale, type Operatore } from "@/lib/sessione";
import { configurazione, nomeOrganizzazione, nomeOperatore, numeriOperatore, praticheAperte, serviziAttivi, type Configurazione, type RigaDocumento } from "@/lib/dati";
import { ultimiExtra, type Extra } from "@/lib/extra";
import { PRIORITA, RUOLI, RUOLO, STATI, dataIt, maiuscola, protocolloCompleto, puoAvanzare } from "@/lib/dominio";

export const metadata: Metadata = { title: { absolute: "eFFe Document" } };
export const dynamic = "force-dynamic";

type Servizio = Awaited<ReturnType<typeof serviziAttivi>>[number];

/** Legge i dati senza mai far fallire la pagina: senza database la home resta comunque visibile. */
async function sicuro<T>(f: () => Promise<T>, vuoto: T): Promise<T> {
  if (!databaseConfigurato) return vuoto;
  try { return await f(); } catch { return vuoto; }
}

export default async function Home() {
  const op = await sicuro(operatoreCorrente, null);
  const conf = await sicuro(configurazione, null);
  const ente = nomeOrganizzazione(conf);
  return (
    <div className="lancio">
      <a className="salta" href="#contenuto">Vai al contenuto</a>
      <main id="contenuto" tabIndex={-1}>
        {op ? <HomeOperatore op={op} conf={conf} /> : <HomePubblica ente={ente} />}
      </main>
      <footer className="piede">
        <span>Copyright © 2010-2026 <a href="http://www.felicepescatore.it" target="_blank" rel="noopener">felicepescatore.it</a>. Codice disponibile con licenza PolyForm Strict 1.0.0.</span>
        <a href="http://www.felicepescatore.it" target="_blank" rel="noopener" title="ing. Felice Pescatore"><Image src="/img/logofp.png" width={102} height={58} alt="ing. Felice Pescatore" style={{ width: 46, height: "auto" }} /></a>
      </footer>
    </div>
  );
}

/* ---------------- visitatori ---------------- */
async function HomePubblica({ ente }: { ente: string }) {
  const [servizi, avvisi, faq] = await Promise.all([
    sicuro(() => serviziAttivi(), [] as Servizio[]),
    sicuro(() => ultimiExtra(0, 3), [] as Extra[]),
    sicuro(() => ultimiExtra(1, 4), [] as Extra[]),
  ]);
  const gruppi = [...Map.groupBy(servizi, (s) => s.tipologia)];
  return (
    <>
      <section className="lancio-hero">
        <div className="lancio-in">
          <p className="lancio-marchio"><span className="brand-mark" aria-hidden="true" />eFFe Document <span>versione 2.0.0</span></p>
          <h1>Gestione documentale con workflow e protocollo, dall&apos;arrivo alla risposta.</h1>
          <p className="lancio-testo">{ente ? `Lo sportello documenti di ${ente}: invia` : "Invia"} una richiesta o un documento e ricevi subito il numero di protocollo. Ogni pratica passa poi a chi se ne occupa, fino alla risposta.</p>
          <div className="lancio-azioni">
            <Link className="bottone primario" href="/sportello/invia"><Icona nome="documento-piu" />Invia un documento</Link>
            <Link className="bottone lancio-secondario" href="/backoffice"><Icona nome="lucchetto" />Area operatori</Link>
          </div>
        </div>
      </section>

      <section className="lancio-in fascia">
        <div className="fascia-testa">
          <h2>Servizi disponibili</h2>
          <p>Scegli il servizio a cui rivolgerti: la richiesta arriva direttamente a chi se ne occupa.</p>
        </div>
        {gruppi.length === 0 ? (
          <p className="vuoto">I servizi non sono ancora stati configurati. Torna a trovarci presto.</p>
        ) : (
          <div className="tipologie">
            {gruppi.map(([t, lista]) => (
              <div className="tipologia" key={t}>
                <h3><Icona nome="cartella" />{t}</h3>
                <ul>{lista.map((s) => <li key={s.id}><Link href={`/sportello/invia/${s.id}`}><span>{s.nome}</span><Icona nome="freccia-destra" /></Link></li>)}</ul>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="fascia-scura">
        <div className="lancio-in">
          <h2>Come funziona</h2>
          <ol className="come-funziona">
            <li><span className="n">1</span><h3>Scegli il servizio</h3><p>Trovi i servizi divisi per area. Prima di scrivere puoi controllare le domande frequenti.</p></li>
            <li><span className="n">2</span><h3>Compila e invia</h3><p>Nome, email e oggetto della richiesta; se serve, allega un file fino a 3 MB.</p></li>
            <li><span className="n">3</span><h3>Ricevi il protocollo</h3><p>Il numero arriva subito, con il codice a barre da stampare: serve per seguire la pratica.</p></li>
            <li><span className="n">4</span><h3>Ottieni la risposta</h3><p>La richiesta viene lavorata e verificata, poi la risposta arriva all&apos;indirizzo email indicato.</p></li>
          </ol>
        </div>
      </section>

      <section className="lancio-in fascia">
        <div className="elenchi">
          <section className="elenco">
            <h2>Avvisi</h2>
            {avvisi.length === 0 ? <p className="vuoto">Per ora non ci sono avvisi.</p> : <ul>{avvisi.map((e) => <li key={e.id}><Link href={`/sportello/leggi/${e.id}`}>{e.titolo}</Link><small>{dataIt(e.data)}</small></li>)}</ul>}
            <p className="tutti"><Link href="/sportello/avvisi">Tutti gli avvisi</Link></p>
          </section>
          <section className="elenco">
            <h2>Domande frequenti</h2>
            {faq.length === 0 ? <p className="vuoto">Per ora non ci sono domande frequenti.</p> : <ul>{faq.map((e) => <li key={e.id}><Link href={`/sportello/leggi/${e.id}`}>{e.titolo}</Link></li>)}</ul>}
            <p className="tutti"><Link href="/sportello/faq">Tutte le domande</Link></p>
          </section>
        </div>
        <div className="lancio-scelte">
          <Link className="azione principale" href="/sportello"><Icona nome="casa" /><h2>Sportello</h2><p>Per chi vuole inviare un documento o una richiesta e consultare avvisi e domande frequenti.</p></Link>
          <Link className="azione" href="/backoffice"><Icona nome="lucchetto" /><h2>Area operatori</h2><p>Protocollo, assegnazioni, risposte e report per chi lavora le pratiche.</p></Link>
          <Link className="azione" href="/guida"><Icona nome="libro" /><h2>Guida</h2><p>Come si usa il sistema, ruolo per ruolo.</p></Link>
        </div>
      </section>
    </>
  );
}

/* ---------------- operatori collegati ---------------- */
type Riquadro = { valore: number | string; etichetta: string; href?: string; accento?: boolean };

async function HomeOperatore({ op, conf }: { op: Operatore; conf: Configurazione | null }) {
  const sigla = conf?.ente_sigla ?? "";
  const nome = op.nome || nomeOperatore(op) || op.login;
  const ora = new Date().toLocaleString("it-IT", { hour: "numeric", hour12: false, timeZone: "Europe/Rome" });
  const saluto = Number(ora) < 13 ? "Buongiorno" : Number(ora) < 18 ? "Buon pomeriggio" : "Buonasera";

  let riquadri: Riquadro[] = [];
  let corpo: React.ReactNode = null;
  let azioni: [string, string, NomeIcona][] = [[paginaIniziale(op.ruolo), "Vai al lavoro", "freccia-destra"]];

  if ([RUOLO.RESPONSABILE, RUOLO.COLLABORATORE, RUOLO.PROTOCOLLATORE, RUOLO.SUPERVISORE].includes(op.ruolo as 1 | 2 | 3 | 5)) {
    const [aperte, numeri] = await Promise.all([sicuro(() => praticheAperte(op), [] as RigaDocumento[]), sicuro(() => numeriOperatore(op), { evase: 0, oggi: 0, mie_evase: 0 })]);
    const mie = aperte.filter((d) => d.id_assegnatario === op.id);
    const daFare = aperte.filter((d) => puoAvanzare(op, d.workflow, d.stato, d.id_assegnatario));
    const urgenti = aperte.filter((d) => d.priorita >= 2);
    if (op.ruolo === RUOLO.PROTOCOLLATORE) {
      const daAssegnare = aperte.filter((d) => d.stato === 0);
      riquadri = [
        { valore: numeri.oggi, etichetta: "protocollati oggi" },
        { valore: aperte.length, etichetta: "pratiche aperte", href: "/backoffice/documenti" },
        { valore: daAssegnare.length, etichetta: "da assegnare: servizio senza responsabile", href: "/backoffice/documenti", accento: daAssegnare.length > 0 },
        { valore: urgenti.length, etichetta: "urgenti o critiche", href: "/backoffice/documenti?priorita=3", accento: urgenti.length > 0 },
      ];
      azioni = [["/backoffice/protocollo/ingresso", "Protocolla in ingresso", "entrata"], ["/backoffice/protocollo/uscita", "Protocolla in uscita", "uscita"], ["/backoffice/documenti", "Tutti i documenti", "vassoio"]];
      corpo = <ElencoPratiche titolo="Le pratiche aperte più urgenti" righe={aperte.slice(0, 8)} op={op} sigla={sigla} vuoto="Nessuna pratica aperta." />;
    } else {
      riquadri = [
        { valore: mie.length, etichetta: "pratiche in carico a te", href: "/backoffice/documenti" },
        { valore: daFare.length, etichetta: "aspettano una tua azione", href: "/backoffice/documenti", accento: daFare.length > 0 },
        { valore: urgenti.filter((d) => d.id_assegnatario === op.id).length, etichetta: "delle tue sono urgenti o critiche", accento: urgenti.some((d) => d.id_assegnatario === op.id) },
        { valore: numeri.mie_evase, etichetta: "chiuse con il tuo contributo negli ultimi 30 giorni" },
      ];
      azioni = [["/backoffice/documenti", "Documenti", "vassoio"], ["/backoffice/ricerca", "Ricerca", "cerca"]];
      corpo = (
        <>
          <ElencoPratiche titolo="Aspettano una tua azione" righe={daFare.slice(0, 8)} op={op} sigla={sigla} vuoto="Niente da fare per ora: nessuna pratica aspetta un tuo passaggio." />
          {op.ruolo === RUOLO.RESPONSABILE && <ElencoPratiche titolo="Pratiche dei tuoi servizi in mano ai collaboratori" righe={aperte.filter((d) => d.id_assegnatario !== op.id).slice(0, 6)} op={op} sigla={sigla} vuoto="Nessuna pratica in lavorazione presso i collaboratori." />}
        </>
      );
    }
  } else if (op.ruolo === RUOLO.AMMINISTRATORE) {
    const [r] = await sicuro(async () => [...await sql<{ aperte: number; evase: number; operatori: number; servizi: number; senza_resp: string[] | null; tipologie: number }[]>`
      select (select count(*)::int from documenti d where (select stato from assegnazioni a where a.id_documento = d.id order by a.id desc limit 1) <> 6) aperte,
             (select count(*)::int from documenti d where (select stato from assegnazioni a where a.id_documento = d.id order by a.id desc limit 1) = 6) evase,
             (select count(*)::int from operatori where abilitato) operatori,
             (select count(*)::int from servizi where abilitato and id_padre is not null) servizi,
             (select count(*)::int from servizi where id_padre is null) tipologie,
             (select array_agg(s.nome order by s.nome) from servizi s where s.abilitato and s.id_padre is not null and not exists (
               select 1 from servizi_operatori so join operatori o on o.id = so.id_operatore where so.id_servizio = s.id and o.ruolo = 1 and o.abilitato)) senza_resp`], []);
    riquadri = r ? [
      { valore: r.aperte, etichetta: "pratiche aperte" }, { valore: r.evase, etichetta: "pratiche evase" },
      { valore: r.operatori, etichetta: "operatori attivi", href: "/backoffice/admin/operatori" }, { valore: r.servizi, etichetta: "servizi attivi", href: "/backoffice/admin/servizi" },
    ] : [];
    const consigli: [string, string][] = [];
    if (!nomeOrganizzazione(conf)) consigli.push(["/backoffice/admin/configurazione", "Imposta nome e sigla della tua organizzazione: compaiono sullo sportello e nei numeri di protocollo."]);
    if (r && r.tipologie === 0) consigli.push(["/backoffice/admin/servizi", "Crea le tipologie e i servizi a cui si rivolgono le richieste, oppure carica i dati di esempio per provare."]);
    if (r?.senza_resp?.length) consigli.push(["/backoffice/admin/servizi", `Questi servizi non hanno un responsabile, quindi i loro documenti restano da assegnare: ${r.senza_resp.join(", ")}.`]);
    azioni = [["/backoffice/admin", "Panoramica", "casa"], ["/backoffice/admin/operatori/nuovo", "Nuovo operatore", "tesserino"], ["/backoffice/admin/esempio", "Dati di esempio", "cartella"]];
    corpo = (
      <section className="pannello">
        <h2>Da sistemare</h2>
        {consigli.length === 0 ? <p className="vuoto">Tutto in ordine: configurazione completa e ogni servizio ha un responsabile.</p>
          : <ul className="consigli">{consigli.map(([h, t]) => <li key={t}><Icona nome="avviso" /><Link href={h}>{t}</Link></li>)}</ul>}
      </section>
    );
  } else {
    const [r] = await sicuro(async () => [...await sql<{ totale: number; evase: number; mese: number }[]>`
      select count(*)::int totale, count(*) filter (where s = 6)::int evase, count(*) filter (where data >= current_date - 30)::int mese
      from (select d.data, (select stato from assegnazioni a where a.id_documento = d.id order by a.id desc limit 1) s from documenti d) x`], []);
    riquadri = r ? [
      { valore: r.totale, etichetta: "documenti protocollati" }, { valore: r.totale - r.evase, etichetta: "pratiche aperte" },
      { valore: r.evase, etichetta: "pratiche evase" }, { valore: r.mese, etichetta: "protocollati negli ultimi 30 giorni" },
    ] : [];
    azioni = [["/backoffice/report?gruppo=0&tipo=1", "Evase e inevase", "grafico"], ["/backoffice/report?gruppo=2&tipo=0", "Tempistica delle inevase", "calendario"], ["/backoffice/report", "Tutti i report", "grafico"]];
  }

  return (
    <>
      <section className="lancio-hero compatto">
        <div className="lancio-in">
          <p className="lancio-marchio"><span className="brand-mark" aria-hidden="true" />eFFe Document <span>{RUOLI[op.ruolo]}</span></p>
          <h1>{saluto}, {nome}.</h1>
          <div className="lancio-azioni">
            {azioni.map(([h, t, i], k) => <Link key={h} className={`bottone ${k === 0 ? "primario" : "lancio-secondario"}`} href={h}><Icona nome={i} />{t}</Link>)}
          </div>
        </div>
      </section>
      <section className="lancio-in fascia">
        {riquadri.length > 0 && (
          <div className="riquadri">
            {riquadri.map((q) => {
              const dentro = <><strong>{q.valore}</strong><span>{q.etichetta}</span></>;
              return q.href ? <Link key={q.etichetta} href={q.href} className={`riquadro${q.accento ? " accento" : ""}`}>{dentro}</Link>
                : <div key={q.etichetta} className={`riquadro${q.accento ? " accento" : ""}`}>{dentro}</div>;
            })}
          </div>
        )}
        {corpo}
        <p className="sotto altri-link"><Link href="/sportello">Vai allo sportello</Link><Link href="/guida">Guida</Link></p>
      </section>
    </>
  );
}

function ElencoPratiche({ titolo, righe, op, sigla, vuoto }: { titolo: string; righe: RigaDocumento[]; op: Operatore; sigla: string; vuoto: string }) {
  return (
    <section className="pannello">
      <h2>{titolo}</h2>
      {righe.length === 0 ? <p className="vuoto">{vuoto}</p> : (
        <ul className="pratiche">
          {righe.map((d) => (
            <li key={d.id} className={`prio-${d.priorita}`}>
              <Link href={`/backoffice/documenti/${d.id}`}>
                <Protocollo numero={protocolloCompleto(sigla, d.protocollo)} tipo={d.protocollo_tipo} />
                <span className="pratica-testo"><strong>{d.oggetto}</strong>
                  <span className="sotto">{d.servizio}, {STATI[d.stato]} dal {dataIt(d.data_stato)}{d.assegnatario && d.id_assegnatario !== op.id ? `, in mano a ${d.assegnatario}` : ""}</span></span>
                <span className={`prio prio-b-${d.priorita}`}>{maiuscola(PRIORITA[d.priorita])}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
