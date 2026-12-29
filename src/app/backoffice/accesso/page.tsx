import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PAGINA_NUOVA_PASSWORD, operatoreCorrente, operatoreDaCompletare, paginaIniziale } from "@/lib/sessione";
import { databaseConfigurato, preparaTabelle, sql } from "@/lib/db";
import { recuperoAbilitato, statoIniziale } from "@/lib/proprietario";
import { configurazione, nomeOrganizzazione } from "@/lib/dati";
import { Icona } from "@/components/icone";
import { ModuloAccesso } from "./ModuloAccesso";
import { demoAttiva } from "@/lib/demo";

const PROVA: [string, string][] = [["protocollo", "registra i documenti"], ["responsabile", "assegna e valida"], ["collaboratore", "lavora le pratiche"], ["supervisore", "autorizza le risposte e vede i report"]];
import { PrimoUtente } from "./PrimoUtente";

export const metadata: Metadata = { title: "Accesso operatori" };
export const dynamic = "force-dynamic";

export default async function Accesso({ searchParams }: { searchParams: Promise<{ recupero?: string; uscito?: string; scaduta?: string }> }) {
  // la schermata la decide il server a ogni apertura
  const stato = await statoIniziale(databaseConfigurato ? sql : null, preparaTabelle);
  if (stato === "accesso" || stato === "primo-utente") {
    const op = await operatoreCorrente();
    if (op) redirect(paginaIniziale(op.ruolo));
    if (await operatoreDaCompletare()) redirect(PAGINA_NUOVA_PASSWORD);
  }
  const parametri = await searchParams;
  const recupero = stato === "accesso" && parametri.recupero === "1" && recuperoAbilitato();
  const conf = stato === "accesso" ? await configurazione() : null;
  const demo = stato === "accesso" && await demoAttiva();

  let titolo = "Accedi", sotto = "", corpo: React.ReactNode;
  if (stato === "non-attiva") {
    titolo = "Non ancora attiva";
    corpo = <p className="messaggio messaggio-info"><Icona nome="info" />Il sito non ha ancora un database. Collegalo al progetto (su Vercel: Storage, Neon) e pubblica di nuovo.</p>;
  } else if (stato === "riprova") {
    titolo = "Riprova tra poco";
    corpo = <p className="messaggio messaggio-errore"><Icona nome="avviso" />Il database non risponde. Se usi il piano gratuito di Neon può stare ripartendo dopo una pausa: ricarica la pagina tra qualche secondo.</p>;
  } else if (stato === "primo-utente" || recupero) {
    titolo = recupero ? "Recupera l'accesso" : "Crea il primo utente";
    sotto = recupero
      ? "Con un nome utente che esiste già ne cambi la password e lo riattivi come amministratore; con uno nuovo crei un altro amministratore."
      : "Il sito è appena installato e non ha ancora utenti. Dimostra di essere il proprietario con un codice che si legge solo dal database.";
    corpo = <PrimoUtente recupero={recupero} />;
  } else {
    sotto = "Usa il nome utente e la password che ti ha dato l'amministratore.";
    corpo = (
      <>
        {parametri.uscito === "1" && <p className="messaggio messaggio-ok" role="status"><Icona nome="ok" />Sei uscito. Per lavorare di nuovo, accedi.</p>}
        {parametri.scaduta === "1" && <p className="messaggio messaggio-info" role="status"><Icona nome="info" />La sessione è scaduta dopo {conf?.scadenza_minuti ?? 30} minuti senza attività: accedi di nuovo.</p>}
        {demo && (
          <div className="credenziali-demo">
            <p><strong>Sito dimostrativo.</strong> Entra con uno degli operatori di prova: la password è uguale al nome utente.</p>
            <ul>{PROVA.map(([l, r]) => <li key={l}><code>{l}</code> <span>{r}</span></li>)}</ul>
          </div>
        )}
        <ModuloAccesso />
        {recuperoAbilitato() && <p className="recupero"><Link href="/backoffice/accesso?recupero=1">Recupera l&apos;accesso dell&apos;amministratore</Link></p>}
      </>
    );
  }

  return (
    <div className="accesso">
      <div className="accesso-lato" role="complementary" aria-label="Presentazione">
        <Link className="brand" href="/"><span className="brand-mark" aria-hidden="true" />eFFe Document</Link>
        <h2>Documenti protocollati, gestiti ed archiviati in un unico posto.</h2>
        <p>Area riservata agli operatori{nomeOrganizzazione(conf) ? ` di ${nomeOrganizzazione(conf)}` : ""}: protocolla, assegna e segui ogni documento fino alla risposta.</p>
      </div>
      <main className="accesso-modulo" id="contenuto">
        <div className={`accesso-box${stato === "primo-utente" || recupero ? " larga" : ""}`}>
          <h1>{titolo}</h1>
          {sotto && <p className="sotto-titolo">{sotto}</p>}
          {corpo}
          <div className="accesso-piede">
            {recupero ? <Link className="indietro" href="/backoffice/accesso">Torna all&apos;accesso</Link> : <Link className="indietro" href="/">Torna al sito</Link>}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/img/logofp.png" alt="FP" width={46} height={46} />
          </div>
        </div>
      </main>
    </div>
  );
}
