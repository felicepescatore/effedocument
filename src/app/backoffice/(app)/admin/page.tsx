import type { Metadata } from "next";
import Link from "next/link";
import { sql } from "@/lib/db";
import { richiediRuolo } from "@/lib/sessione";
import { RUOLO } from "@/lib/dominio";
import { configurazione } from "@/lib/dati";
import { datiEsempioPresenti } from "@/lib/dati-esempio.mjs";
import { ModuloAzione } from "@/components/ModuloAzione";
import { caricaEsempio } from "./azioni";
import { Testata, Messaggio } from "@/components/Pagina";
import { Icona, type NomeIcona } from "@/components/icone";

export const metadata: Metadata = { title: "Panoramica" };

export default async function Panoramica({ searchParams }: { searchParams: Promise<{ esempio?: string }> }) {
  await richiediRuolo(RUOLO.AMMINISTRATORE);
  const [[c], conf] = await Promise.all([sql<Record<string, number>[]>`
    select (select count(*)::int from servizi where id_padre is not null) servizi, (select count(*)::int from servizi where id_padre is null) tipologie,
           (select count(*)::int from uffici) uffici, (select count(*)::int from operatori) operatori, (select count(*)::int from operatori where abilitato) operatori_attivi,
           (select count(*)::int from utenti) utenti, (select count(*)::int from extra where tipo = 0) avvisi, (select count(*)::int from extra where tipo = 1) faq,
           (select count(*)::int from documenti) documenti`, configurazione()]);
  const esempio = await datiEsempioPresenti(sql);
  const schede: { href: string; icona: NomeIcona; titolo: string; testo: string; conteggio: string }[] = [
    { href: "servizi", icona: "strati", titolo: "Servizi", testo: "Le tipologie di pratica e i servizi a cui si rivolgono le richieste, con il loro workflow.", conteggio: `${c.tipologie} tipologie, ${c.servizi} servizi` },
    { href: "uffici", icona: "edificio", titolo: "Uffici", testo: "Gli uffici dell'ente che ricevono i documenti.", conteggio: `${c.uffici} uffici` },
    { href: "operatori", icona: "tesserino", titolo: "Operatori", testo: "Chi lavora nel back office, con il ruolo e i servizi di competenza.", conteggio: `${c.operatori_attivi} attivi su ${c.operatori}` },
    { href: "utenti", icona: "persone", titolo: "Utenti", testo: "Cittadini e organizzazioni che hanno inviato almeno un documento.", conteggio: `${c.utenti} utenti` },
    { href: "avvisi", icona: "megafono", titolo: "Avvisi", testo: "Le comunicazioni pubblicate sullo sportello.", conteggio: `${c.avvisi} avvisi` },
    { href: "faq", icona: "domanda", titolo: "Domande frequenti", testo: "Le risposte pronte che lo sportello mostra prima dell'invio.", conteggio: `${c.faq} domande` },
    { href: "configurazione", icona: "ingranaggio", titolo: "Configurazione", testo: "Nome e sigla dell'ente, accesso con LDAP, mittente delle email.", conteggio: conf.ente ? `${conf.ente}, sigla ${conf.ente_sigla}` : "da completare" },
  ];
  return (
    <>
      <Testata titolo="Panoramica" />
      <div className="contenuto">
        {(await searchParams).esempio && <Messaggio>Dati di esempio caricati: {Number((await searchParams).esempio)} documenti, 5 operatori, 3 uffici, 5 servizi, avvisi e domande frequenti. Per provarli esci ed entra, per esempio, come &quot;responsabile&quot; (password: responsabile).</Messaggio>}
        <p className="sotto" style={{ marginBottom: 16 }}>{c.documenti} documenti protocollati finora.</p>
        <div className="azioni azioni-admin">
          {schede.map((s) => (
            <Link key={s.href} className="azione" href={`/backoffice/admin/${s.href}`}>
              <Icona nome={s.icona} /><h2>{s.titolo}</h2><p>{s.testo}</p><span className="conteggio">{s.conteggio}</span>
            </Link>
          ))}
        </div>
        <section className="pannello pannello-stretto">
          <h2>Dati di esempio</h2>
          {esempio ? (
            <p className="sotto">I dati di esempio sono già caricati. Gli operatori di prova (protocollo, responsabile, collaboratore, supervisore, report) hanno password uguale al nome utente: disattivali da Operatori quando non servono più.</p>
          ) : (
            <ModuloAzione azione={caricaEsempio} pulsante="Carica i dati di esempio">
              <p>Per provare il sistema senza inserire tutto a mano: 3 uffici, 3 tipologie con 5 servizi (anche una con workflow avanzato), 5 operatori, uno per ruolo, 9 documenti in stati diversi, avvisi e domande frequenti.</p>
              <p className="sotto">Si aggiungono ai dati che ci sono già e non si tolgono con un clic. Gli operatori di prova hanno password uguale al nome utente: non usarli su un sito con dati veri.</p>
              <label className="scelta"><input type="checkbox" name="conferma" required />Ho capito, carica i dati di esempio</label>
            </ModuloAzione>
          )}
        </section>
      </div>
    </>
  );
}
