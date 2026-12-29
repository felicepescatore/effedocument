import Link from "next/link";
import Image from "next/image";
import { Icona } from "@/components/icone";

export default function Benvenuto() {
  return (
    <div className="lancio" style={{ display: "contents" }}>
      <main>
        <section className="lancio-hero">
          <div className="lancio-in">
            <p className="lancio-marchio"><span className="brand-mark" aria-hidden="true" />eFFe Document <span>versione 2.0.0</span></p>
            <h1>Gestione documentale con workflow e protocollo, dall&apos;arrivo alla risposta.</h1>
            <p className="lancio-testo">Benvenuti in eFFe Document: registra i documenti in ingresso e in uscita, assegna il protocollo con codice a barre e segui ogni pratica attraverso il suo workflow, fino alla risposta al richiedente.</p>
          </div>
        </section>
        <section className="lancio-in lancio-scelte" aria-label="Accesso">
          <Link className="azione principale" href="/sportello"><Icona nome="casa" /><h2>Sportello</h2><p>Per chi vuole inviare un documento o una richiesta agli uffici e consultare avvisi e domande frequenti.</p></Link>
          <Link className="azione" href="/backoffice"><Icona nome="lucchetto" /><h2>Area operatori</h2><p>Protocollo, assegnazioni, risposte e report per chi lavora le pratiche.</p></Link>
          <Link className="azione" href="/guida"><Icona nome="libro" /><h2>Guida</h2><p>Come si usa il sistema, ruolo per ruolo.</p></Link>
        </section>
      </main>
      <footer className="piede">
        <span>Copyright © 2010-2026 <a href="http://www.felicepescatore.it" target="_blank" rel="noopener">felicepescatore.it</a>. Codice disponibile con licenza PolyForm Strict 1.0.0.</span>
        <a href="http://www.felicepescatore.it" target="_blank" rel="noopener" title="ing. Felice Pescatore"><Image src="/img/logofp.png" width={102} height={58} alt="ing. Felice Pescatore" style={{ width: 46, height: "auto" }} /></a>
      </footer>
    </div>
  );
}
