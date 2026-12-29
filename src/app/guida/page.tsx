import type { Metadata } from "next";
import Link from "next/link";
import { Piede } from "@/components/Piede";
import { Icona } from "@/components/icone";
import { GUIDA } from "./contenuto";

export const metadata: Metadata = { title: "Guida" };

const INDICE: [string, string, [string, string][]][] = [
  ["introduzione", "Introduzione", []],
  ["pubblicazione", "Pubblicazione", []],
  ["workflow", "I workflow", [["wf-semplice", "Workflow semplice"], ["wf-avanzato", "Workflow avanzato"]]],
  ["protocollo", "Il numero di protocollo", []],
  ["backoffice", "Back office", [["amministratore", "Amministratore"], ["responsabile", "Responsabile del servizio"], ["protocollatore", "Protocollatore"], ["collaboratore", "Collaboratore"], ["supervisore", "Supervisore"], ["report", "Visualizzatore report"]]],
  ["frontoffice", "Sportello", [["nuovo-documento", "Inviare un documento"]]],
];

export default function Guida() {
  return (
    <>
      <header className="guida-barra">
        <Link className="brand" href="/"><span className="brand-mark" aria-hidden="true" />eFFe Document</Link>
        <span className="guida-titolo">Guida</span>
        <Link className="torna" href="/backoffice"><Icona nome="lucchetto" />Area operatori</Link>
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
        <main className="guida-testo">
          <h1>Guida di eFFe Document</h1>
          <p className="guida-sommario">Come funziona il sistema: workflow, numero di protocollo, ruoli del back office e invio dei documenti dallo sportello.</p>
          <div dangerouslySetInnerHTML={{ __html: GUIDA }} />
        </main>
      </div>
      <Piede />
    </>
  );
}
