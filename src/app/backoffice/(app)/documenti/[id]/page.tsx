import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { richiediRuolo, RUOLI_DOCUMENTI } from "@/lib/sessione";
import { documento, puoVedere, risposte, sigla, storico } from "@/lib/dati";
import { STATI, dataIt, maiuscola, protocolloCompleto, puoAvanzare, puoCambiareAssegnatario, puoCambiareServizio, puoRispondere } from "@/lib/dominio";
import { Testata, Messaggio } from "@/components/Pagina";
import { Icona } from "@/components/icone";
import { RiepilogoDocumento, DatiDocumento } from "@/components/SchedaDocumento";

export const metadata: Metadata = { title: "Dettagli del documento" };

export default async function Dettaglio({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ inviata?: string }> }) {
  const op = await richiediRuolo(...RUOLI_DOCUMENTI);
  const id = Number((await params).id);
  if (!Number.isInteger(id) || !(await puoVedere(op, id))) notFound();
  const [d, s, passi, risp] = await Promise.all([documento(id), sigla(), storico(id), risposte(id)]);
  if (!d) notFound();
  const sp = await searchParams;

  return (
    <>
      <Testata titolo={`Documento ${protocolloCompleto(s, d.protocollo)}`} azioni={
        <>
          {puoAvanzare(op, d.workflow, d.stato, d.id_assegnatario) && <Link className="bottone" href={`/backoffice/documenti/${id}/stato`}><Icona nome="freccia-destra" />Fai avanzare</Link>}
          {puoRispondere(op, d) && <Link className="bottone primario" href={`/backoffice/documenti/${id}/risposta`}><Icona nome="busta" />Invia la risposta</Link>}
          {puoCambiareAssegnatario(op, d) && <Link className="bottone secondario" href={`/backoffice/documenti/${id}/assegnatario`}><Icona nome="persona" />Cambia operatore</Link>}
          {puoCambiareServizio(op, d) && <Link className="bottone secondario" href={`/backoffice/documenti/${id}/servizio`}><Icona nome="scambia" />Cambia servizio</Link>}
          <a className="bottone secondario" href={`/barcode/${d.protocollo}`} target="_blank"><Icona nome="codice-barre" />Codice a barre</a>
          <Link className="bottone secondario" href="/backoffice/documenti"><Icona nome="freccia-sinistra" />Torna ai documenti</Link>
        </>} />
      <div className="contenuto">
        {sp.inviata && <Messaggio>Risposta inviata al richiedente.</Messaggio>}
        <section className="pannello dettaglio">
          <RiepilogoDocumento d={d} sigla={s} />
          <DatiDocumento d={d} />

          {risp.length > 0 && (
            <>
              <h2>Risposta al richiedente</h2>
              {risp.slice(0, 1).map((r) => (
                <div key={r.id}>
                  <div className="storico-nota">{r.testo}</div>
                  <p className="sotto">Preparata il {dataIt(r.data_risposta)}{r.inviata ? `, inviata il ${dataIt(r.inviata.toISOString().slice(0, 10))}` : ", non ancora inviata"}
                    {r.allegato && <>. Allegato: <a href={`/allegati/${encodeURIComponent(r.allegato)}`}>{r.allegato}</a></>}</p>
                  {r.nota_responsabile && <><p><strong>Nota del responsabile</strong> ({dataIt(r.data_nota)})</p><div className="storico-nota">{r.nota_responsabile}</div></>}
                </div>
              ))}
            </>
          )}

          <h2>Storico</h2>
          <ol className="storico">
            {passi.map((p) => (
              <li key={p.id}>
                <div className="storico-testa">
                  <span className="stato">{maiuscola(STATI[p.stato])}</span>
                  <span className="sotto">{dataIt(p.data)}{p.operatore ? `, ${p.operatore}` : ", nessun operatore"}</span>
                </div>
                {p.nota && <div className="storico-nota">{p.nota}</div>}
                {p.allegato && <a className="allegato" href={`/allegati/${encodeURIComponent(p.allegato)}`}><Icona nome="graffetta" /><span>{p.allegato}</span></a>}
              </li>
            ))}
          </ol>
        </section>
      </div>
    </>
  );
}
