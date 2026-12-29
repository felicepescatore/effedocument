import type { Metadata } from "next";
import Link from "next/link";
import { Piede } from "@/components/Piede";
import { Icona } from "@/components/icone";
import { GUIDA } from "./contenuto";
import { UtenteBadge } from "@/components/UtenteBadge";
import { BarraSessione } from "@/components/BarraSessione";
import { DASHBOARD } from "@/lib/percorsi";
import { databaseConfigurato } from "@/lib/db";
import { operatoreCorrente } from "@/lib/sessione";

export const metadata: Metadata = { title: "Guida" };

const INDICE: [string, string, [string, string][]][] = [
  ["introduzione", "Introduzione", []],
  ["per-iniziare", "Per iniziare", [["avvio", "Il primo accesso"], ["configura", "Configura l'organizzazione"], ["prova", "Prova con i dati di esempio"], ["demo-pubblica", "Demo pubblica"], ["ripulisci", "Ripartire puliti"], ["se-non-entri", "Se qualcuno non entra"]]],
  ["pubblicazione", "Pubblicazione", []],
  ["workflow", "I workflow", [["wf-semplice", "Workflow semplice"], ["wf-avanzato", "Workflow avanzato"]]],
  ["protocollo", "Il numero di protocollo", []],
  ["backoffice", "Back office", [["dashboard", "Dashboard e uscita"], ["password", "Password e primo accesso"], ["amministratore", "Amministratore"], ["casella", "Configurazione email"], ["dati-esempio", "Dati di esempio"], ["responsabile", "Responsabile del servizio"], ["protocollatore", "Protocollatore"], ["collaboratore", "Collaboratore"], ["supervisore", "Supervisore"], ["report", "Report"]]],
  ["demo", "Modalità demo", []],
  ["frontoffice", "Sportello", [["nuovo-documento", "Inviare un documento"]]],
];

export const dynamic = "force-dynamic";

export default async function Guida() {
  const op = databaseConfigurato ? await operatoreCorrente().catch(() => null) : null;
  return (
    <>
      <header className="guida-barra">
        <span className="brand-blocco">
          <span><Link className="brand" href={op ? DASHBOARD : "/"} title={op ? "La mia dashboard" : "Pagina iniziale"}><span className="brand-mark" aria-hidden="true" />eFFe Document</Link><span className="guida-titolo">Guida</span></span>
          {op && <UtenteBadge login={op.login} ruolo={op.ruolo} />}
        </span>
        {op ? <BarraSessione scura /> : <Link className="torna" href="/backoffice"><Icona nome="lucchetto" />Area operatori</Link>}
        <Link className="torna torna-2" href="/"><Icona nome="casa" />Pagina iniziale</Link>
      </header>
      <div className="guida-corpo">
        <nav className="guida-indice" aria-label="Indice della guida">
          <div className="guida-indice-titolo">In questa guida</div>
          <ol>
            {INDICE.map(([id, t, sub]) => (
              <li key={id}><a href={`#${id}`}>{t}</a>{sub.length > 0 && <ol>{sub.map(([i, s]) => <li key={i}><a href={`#${i}`}>{s}</a></li>)}</ol>}</li>
            ))}
          </ol>
        </nav>
        <main className="guida-testo" id="contenuto">
          <h1>Guida di eFFe Document</h1>
          <p className="guida-sommario">Come funziona il sistema: workflow, numero di protocollo, ruoli del back office e invio dei documenti dallo sportello.</p>
          <div dangerouslySetInnerHTML={{ __html: GUIDA }} />
        </main>
      </div>
      <Piede />
    </>
  );
}
