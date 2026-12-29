import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Icona } from "@/components/icone";
import { redirect } from "next/navigation";
import { DASHBOARD } from "@/lib/percorsi";
import { databaseConfigurato } from "@/lib/db";
import { operatoreCorrente } from "@/lib/sessione";
import { configurazione, nomeOrganizzazione, serviziAttivi } from "@/lib/dati";
import { ultimiExtra, type Extra } from "@/lib/extra";
import { dataIt } from "@/lib/dominio";

export const metadata: Metadata = { title: { absolute: "eFFe Document" } };
export const dynamic = "force-dynamic";

type Servizio = Awaited<ReturnType<typeof serviziAttivi>>[number];

/** Legge i dati senza mai far fallire la pagina: senza database la home resta comunque visibile. */
async function sicuro<T>(f: () => Promise<T>, vuoto: T): Promise<T> {
  if (!databaseConfigurato) return vuoto;
  try { return await f(); } catch { return vuoto; }
}

export default async function Home() {
  // una sola vista per gli operatori: la loro dashboard
  if (await sicuro(operatoreCorrente, null)) redirect(DASHBOARD);
  const conf = await sicuro(configurazione, null);
  const ente = nomeOrganizzazione(conf);
  return (
    <div className="lancio">
      <a className="salta" href="#contenuto">Vai al contenuto</a>
      <main id="contenuto" tabIndex={-1}>
        <HomePubblica ente={ente} />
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
            <li><span className="n">3</span><h3>Ricevi il protocollo</h3><p>Il numero arriva subito: serve per seguire la pratica.</p></li>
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
          <Link className="azione" href="/sportello/guida"><Icona nome="libro" /><h2>Guida</h2><p>Come inviare una richiesta, che cosa significa il numero di protocollo e che cosa succede dopo.</p></Link>
        </div>
      </section>
    </>
  );
}

