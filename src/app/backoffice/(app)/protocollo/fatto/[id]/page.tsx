import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { richiediRuolo } from "@/lib/sessione";
import { documento, sigla } from "@/lib/dati";
import { RUOLO, TIPO_PROTOCOLLO, dataIt, protocolloCompleto } from "@/lib/dominio";
import { Testata, Messaggio } from "@/components/Pagina";
import { Icona, Protocollo } from "@/components/icone";

export const metadata: Metadata = { title: "Protocollo registrato" };

export default async function Fatto({ params }: { params: Promise<{ id: string }> }) {
  await richiediRuolo(RUOLO.PROTOCOLLATORE);
  const [d, s] = await Promise.all([documento(Number((await params).id)), sigla()]);
  if (!d) notFound();
  const tipo = d.protocollo_tipo === 0 ? "ingresso" : "uscita";
  return (
    <>
      <Testata titolo="Protocollo registrato" />
      <div className="contenuto">
        <section className="pannello pannello-stretto conferma">
          <Messaggio>Documento registrato nel protocollo in {TIPO_PROTOCOLLO[d.protocollo_tipo]} il {dataIt(d.data)}.</Messaggio>
          <Protocollo numero={protocolloCompleto(s, d.protocollo)} tipo={d.protocollo_tipo} grande />
          <dl className="riepilogo">
            <dt>Servizio</dt><dd>{d.servizio}</dd>
            <dt>{d.protocollo_tipo === 0 ? "Mittente" : "Destinatario"}</dt><dd>{d.utente ?? d.email_utente}</dd>
            <dt>In carico a</dt><dd>{d.assegnatario ?? "da assegnare: il servizio non ha un responsabile"}</dd>
          </dl>
          <div className="conferma-azioni">
            <a className="bottone primario" href={`/barcode/${d.protocollo}`} target="_blank"><Icona nome="codice-barre" />Stampa il codice a barre</a>
            <Link className="bottone" href={`/backoffice/protocollo/${tipo}`}><Icona nome="piu" />Protocolla un altro documento</Link>
            <Link className="bottone secondario" href="/backoffice/documenti">Torna ai documenti</Link>
          </div>
        </section>
      </div>
    </>
  );
}
