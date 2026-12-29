import type { Metadata } from "next";
import Link from "next/link";
import { ultimiExtra } from "@/lib/extra";
import { configurazione, nomeOrganizzazione } from "@/lib/dati";
import { ElencoExtra } from "@/components/ElencoExtra";
import { Icona } from "@/components/icone";

export const metadata: Metadata = { title: "Sportello documenti" };
export const dynamic = "force-dynamic";

export default async function Sportello() {
  const [avvisi, faq, conf] = await Promise.all([ultimiExtra(0), ultimiExtra(1), configurazione()]);
  return (
    <>
      <div className="fo-intro">
        <h1>Sportello documenti{nomeOrganizzazione(conf) ? ` di ${nomeOrganizzazione(conf)}` : ""}</h1>
        <p>Invia una richiesta o un documento agli uffici: ricevi subito un numero di protocollo. Prima di scrivere, controlla se la tua domanda ha già una risposta tra le domande frequenti.</p>
      </div>
      <div className="azioni">
        <Link className="azione principale" href="/sportello/invia"><Icona nome="documento-piu" /><h2>Invia un documento</h2><p>Compila il modulo, allega un file e ricevi il numero di protocollo.</p></Link>
        <Link className="azione" href="/sportello/faq"><Icona nome="domanda" /><h2>Domande frequenti</h2><p>Le risposte alle domande più comuni, divise per argomento.</p></Link>
        <Link className="azione" href="/sportello/avvisi"><Icona nome="megafono" /><h2>Avvisi</h2><p>Comunicazioni e annunci pubblicati dagli uffici.</p></Link>
      </div>
      <div className="elenchi">
        <ElencoExtra titolo="Ultimi avvisi" voci={avvisi} vuoto="Per ora non ci sono avvisi." />
        <ElencoExtra titolo="Ultime domande frequenti" voci={faq} vuoto="Per ora non ci sono domande frequenti." />
      </div>
    </>
  );
}
