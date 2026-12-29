import { Icona, Protocollo } from "./icone";
import { MODALITA_RICEZIONE, PRIORITA, STATI, TIPO_PROTOCOLLO, dataIt, maiuscola, protocolloCompleto } from "@/lib/dominio";
import type { documento } from "@/lib/dati";

type Doc = NonNullable<Awaited<ReturnType<typeof documento>>>;

/** Riepilogo compatto di un documento, in testa alle pagine di lavoro. */
export function RiepilogoDocumento({ d, sigla }: { d: Doc; sigla: string }) {
  return (
    <>
      <div className="dettaglio-testa">
        <Protocollo numero={protocolloCompleto(sigla, d.protocollo)} tipo={d.protocollo_tipo} />
        <span className="stato">{maiuscola(STATI[d.stato])}</span>
        <span className={`prio prio-b-${d.priorita}`}>{maiuscola(PRIORITA[d.priorita])}</span>
      </div>
      <p className="dettaglio-oggetto">{d.oggetto}</p>
      <dl className="riepilogo">
        <dt>Servizio</dt><dd>{d.servizio}{d.tipologia ? `, ${d.tipologia}` : ""}</dd>
        <dt>Protocollato il</dt><dd>{dataIt(d.data)}, {TIPO_PROTOCOLLO[d.protocollo_tipo]}</dd>
        <dt>Richiedente</dt><dd>{d.utente ?? "—"}{d.email_utente ? ` (${d.email_utente})` : ""}</dd>
        <dt>In carico a</dt><dd>{d.assegnatario ?? "da assegnare"}</dd>
      </dl>
    </>
  );
}

export function DatiDocumento({ d }: { d: Doc }) {
  return (
    <dl className="riepilogo">
      <dt>Ufficio</dt><dd>{d.ufficio ?? "—"}</dd>
      <dt>{d.protocollo_tipo === 1 ? "Inviato via" : "Ricevuto via"}</dt><dd>{MODALITA_RICEZIONE[d.modalita_ricezione] ?? "—"}</dd>
      {d.protocollo_esterno && <><dt>Protocollo esterno</dt><dd>{d.protocollo_esterno}</dd></>}
      {d.data_invio && <><dt>Data di invio</dt><dd>{dataIt(d.data_invio)}</dd></>}
      {d.telefono_utente && <><dt>Telefono</dt><dd>{d.telefono_utente}</dd></>}
      <dt>Allegato</dt>
      <dd>{d.allegato ? <a className="allegato" href={`/allegati/${encodeURIComponent(d.allegato)}`}><Icona nome="graffetta" /><span>{d.allegato}</span></a> : "nessuno"}</dd>
    </dl>
  );
}
