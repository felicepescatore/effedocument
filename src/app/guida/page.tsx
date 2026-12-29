import type { Metadata } from "next";
import Link from "next/link";
import { Piede } from "@/components/Piede";
import { Icona } from "@/components/icone";
import { GUIDA_UTENTE } from "./contenuto";
import { UtenteBadge } from "@/components/UtenteBadge";
import { BarraSessione } from "@/components/BarraSessione";
import { TestoGuida, type VoceIndice } from "@/components/TestoGuida";
import { DASHBOARD } from "@/lib/percorsi";
import { databaseConfigurato } from "@/lib/db";
import { operatoreCorrente } from "@/lib/sessione";

export const metadata: Metadata = { title: "Guida utente" };
export const dynamic = "force-dynamic";

const INDICE: VoceIndice[] = [
  ["sportello", "Lo sportello", []],
  ["invia", "Inviare un documento", [["consigli", "Prima di inviare"]]],
  ["protocollo", "Il numero di protocollo", []],
  ["dopo", "Che cosa succede dopo", []],
  ["domande", "Domande frequenti e avvisi", []],
];

/** Guida utente: pubblica, per chi invia richieste e documenti dallo sportello. */
export default async function GuidaUtente() {
  const op = databaseConfigurato ? await operatoreCorrente().catch(() => null) : null;
  return (
    <>
      <a className="salta" href="#contenuto">Vai al contenuto</a>
      <header className="guida-barra">
        <span className="brand-blocco">
          <span><Link className="brand" href={op ? DASHBOARD : "/"} title={op ? "La mia dashboard" : "Pagina iniziale"}><span className="brand-mark" aria-hidden="true" />eFFe Document</Link><span className="guida-titolo">Guida utente</span></span>
          {op && <UtenteBadge login={op.login} ruolo={op.ruolo} />}
        </span>
        {op ? <BarraSessione scura /> : <Link className="torna" href="/sportello"><Icona nome="documento-piu" />Vai allo sportello</Link>}
        {!op && <Link className="torna torna-2" href="/"><Icona nome="casa" />Pagina iniziale</Link>}
      </header>
      <TestoGuida titolo="Guida utente" indice={INDICE} html={GUIDA_UTENTE}
        sommario="Come inviare una richiesta o un documento dallo sportello, che cosa significa il numero di protocollo e che cosa succede dopo." />
      <Piede />
    </>
  );
}
