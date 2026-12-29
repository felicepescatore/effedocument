import type { Metadata } from "next";
import Link from "next/link";
import { sql } from "@/lib/db";
import { richiediRuolo } from "@/lib/sessione";
import { RUOLO } from "@/lib/dominio";
import { configurazione } from "@/lib/dati";
import { datiEsempioPresenti } from "@/lib/dati-esempio.mjs";
import { Testata } from "@/components/Pagina";
import { Icona, type NomeIcona } from "@/components/icone";

export const metadata: Metadata = { title: "Panoramica" };

export default async function Panoramica() {
  await richiediRuolo(RUOLO.AMMINISTRATORE);
  const [[c], conf] = await Promise.all([sql<Record<string, number>[]>`
    select (select count(*)::int from servizi where id_padre is not null) servizi, (select count(*)::int from servizi where id_padre is null) tipologie,
           (select count(*)::int from uffici) uffici, (select count(*)::int from operatori) operatori, (select count(*)::int from operatori where abilitato) operatori_attivi,
           (select count(*)::int from utenti) utenti, (select count(*)::int from extra where tipo = 0) avvisi, (select count(*)::int from extra where tipo = 1) faq,
           (select count(*)::int from documenti) documenti`, configurazione()]);
  const esempio = await datiEsempioPresenti(sql);
  const schede: { href: string; icona: NomeIcona; titolo: string; testo: string; conteggio: string }[] = [
    { href: "servizi", icona: "strati", titolo: "Servizi", testo: "Le tipologie di pratica e i servizi a cui si rivolgono le richieste, con il loro workflow.", conteggio: `${c.tipologie} tipologie, ${c.servizi} servizi` },
    { href: "uffici", icona: "edificio", titolo: "Uffici", testo: "Gli uffici che ricevono i documenti.", conteggio: `${c.uffici} uffici` },
    { href: "operatori", icona: "tesserino", titolo: "Operatori", testo: "Chi lavora nel back office, con il ruolo e i servizi di competenza.", conteggio: `${c.operatori_attivi} attivi su ${c.operatori}` },
    { href: "utenti", icona: "persone", titolo: "Utenti", testo: "Cittadini e organizzazioni che hanno inviato almeno un documento.", conteggio: `${c.utenti} utenti` },
    { href: "avvisi", icona: "megafono", titolo: "Avvisi", testo: "Le comunicazioni pubblicate sullo sportello.", conteggio: `${c.avvisi} avvisi` },
    { href: "faq", icona: "domanda", titolo: "Domande frequenti", testo: "Le risposte pronte che lo sportello mostra prima dell'invio.", conteggio: `${c.faq} domande` },
    { href: "configurazione", icona: "ingranaggio", titolo: "Configurazione", testo: "Nome e sigla dell'organizzazione, accesso con LDAP, mittente delle email.", conteggio: conf.ente ? `${conf.ente}, sigla ${conf.ente_sigla}` : "da completare" },
    { href: "esempio", icona: "cartella", titolo: "Dati di esempio", testo: "Carica dati di prova per esplorare il sistema, e cancellali quando hai finito.", conteggio: esempio ? "caricati" : "non caricati" },
  ];
  return (
    <>
      <Testata titolo="Panoramica" />
      <div className="contenuto">
        <p className="sotto" style={{ marginBottom: 16 }}>{c.documenti} documenti protocollati finora.</p>
        <div className="azioni azioni-admin">
          {schede.map((s) => (
            <Link key={s.href} className="azione" href={`/backoffice/admin/${s.href}`}>
              <Icona nome={s.icona} /><h2>{s.titolo}</h2><p>{s.testo}</p><span className="conteggio">{s.conteggio}</span>
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}
