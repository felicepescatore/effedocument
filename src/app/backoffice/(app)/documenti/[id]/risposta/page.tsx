import type { Metadata } from "next";
import { demoAttiva } from "@/lib/demo";
import { notFound } from "next/navigation";
import { richiediRuolo, RUOLI_DOCUMENTI } from "@/lib/sessione";
import { documento, risposte, sigla, puoVedere } from "@/lib/dati";
import { puoRispondere, dataIt } from "@/lib/dominio";
import { emailConfigurata } from "@/lib/email";
import { Testata, Messaggio } from "@/components/Pagina";
import { ModuloAzione } from "@/components/ModuloAzione";
import { RiepilogoDocumento } from "@/components/SchedaDocumento";
import { inviaRisposta } from "../../azioni";

export const metadata: Metadata = { title: "Invia la risposta" };

export default async function Risposta({ params }: { params: Promise<{ id: string }> }) {
  const op = await richiediRuolo(...RUOLI_DOCUMENTI);
  const id = Number((await params).id);
  if (!Number.isInteger(id) || !(await puoVedere(op, id))) notFound();
  const [d, s, risp] = await Promise.all([documento(id), sigla(), risposte(id)]);
  if (!d) notFound();
  const r = risp[0];
  const demo = await demoAttiva();
  return (
    <>
      <Testata titolo="Invia la risposta al richiedente" />
      <div className="contenuto">
        <section className="pannello pannello-stretto">
          <RiepilogoDocumento d={d} sigla={s} />
          {!puoRispondere(op, d) ? <Messaggio tipo="errore">La risposta si invia quando il documento è validato (autorizzato, nel workflow avanzato).</Messaggio>
            : !r ? <Messaggio tipo="info">Non c&apos;è ancora una risposta preparata per questo documento.</Messaggio>
            : (
              <>
                {demo ? <Messaggio tipo="info">Sito dimostrativo: l&apos;email non parte davvero, la risposta viene solo segnata come inviata.</Messaggio>
                  : !(await emailConfigurata()) && <Messaggio tipo="info">L&apos;invio email non è ancora configurato: chiedi all&apos;amministratore di completare la configurazione email in Configurazione.</Messaggio>}
                {r.inviata && <Messaggio tipo="info">Questa risposta è già stata inviata il {dataIt(r.inviata.toISOString().slice(0, 10))}. Puoi inviarla di nuovo.</Messaggio>}
                <dl className="riepilogo">
                  <dt>A</dt><dd>{d.email_utente ?? "nessun indirizzo"}</dd>
                  <dt>In copia</dt><dd>l&apos;operatore che ha il documento in carico</dd>
                  {r.allegato && <><dt>Allegato</dt><dd>{r.allegato}</dd></>}
                </dl>
                <div className="storico-nota">{r.testo}</div>
                <ModuloAzione azione={inviaRisposta} pulsante="Invia la risposta" annulla={`/backoffice/documenti/${id}`}>
                  <input type="hidden" name="id" value={id} />
                </ModuloAzione>
              </>
            )}
        </section>
      </div>
    </>
  );
}
