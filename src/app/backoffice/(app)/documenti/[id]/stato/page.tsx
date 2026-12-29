import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { richiediRuolo, RUOLI_DOCUMENTI } from "@/lib/sessione";
import { documento, sigla, puoVedere } from "@/lib/dati";
import { STATI, STATO, maiuscola, prossimoStato, puoAvanzare, sceltePossibili } from "@/lib/dominio";
import { Testata, Messaggio } from "@/components/Pagina";
import { ModuloAzione } from "@/components/ModuloAzione";
import { RiepilogoDocumento } from "@/components/SchedaDocumento";
import { avanzaStato } from "../../azioni";

export const metadata: Metadata = { title: "Avanzamento dello stato" };

export default async function Stato({ params }: { params: Promise<{ id: string }> }) {
  const op = await richiediRuolo(...RUOLI_DOCUMENTI);
  const id = Number((await params).id);
  if (!Number.isInteger(id) || !(await puoVedere(op, id))) notFound();
  const [d, s] = await Promise.all([documento(id), sigla()]);
  if (!d) notFound();
  const puo = puoAvanzare(op, d.workflow, d.stato, d.id_assegnatario);
  const scelte = sceltePossibili(d.workflow, d.stato);
  const versoPredisposto = prossimoStato(d.workflow, d.stato) === STATO.PREDISPOSTO;
  const etichettaNota = versoPredisposto ? "Risposta da inviare al richiedente" : d.stato === STATO.PREDISPOSTO ? "Nota sulla risposta" : "Nota";
  const aiuto = versoPredisposto ? "Il testo passa al responsabile del servizio, che lo valida o lo rimanda indietro."
    : d.stato === STATO.PREDISPOSTO ? "Facoltativa: resta accanto alla risposta, utile se la rimandi in lavorazione." : "Facoltativa: resta nello storico del documento.";

  return (
    <>
      <Testata titolo="Fai avanzare il documento" />
      <div className="contenuto">
        <section className="pannello pannello-stretto">
          <RiepilogoDocumento d={d} sigla={s} />
          {!puo ? <Messaggio tipo="errore">Non puoi far avanzare questo documento nello stato attuale.</Messaggio> : (
            <ModuloAzione azione={avanzaStato} pulsante="Conferma" annulla={`/backoffice/documenti/${id}`} file>
              <input type="hidden" name="id" value={id} />
              <div className="campo">
                <span className="etichetta">Nuovo stato</span>
                {scelte.length === 1 ? (
                  <><input type="hidden" name="stato" value={scelte[0]} /><p>Da <strong>{STATI[d.stato]}</strong> a <strong>{STATI[scelte[0]]}</strong></p></>
                ) : (
                  <div className="scelte">
                    {scelte.map((st, i) => (
                      <label key={st} className="scelta"><input type="radio" name="stato" value={st} defaultChecked={i === 0} required />
                        {maiuscola(STATI[st])}{st < d.stato ? " (rimanda indietro)" : ""}</label>
                    ))}
                  </div>
                )}
              </div>
              <div className="campo">
                <label htmlFor="nota">{etichettaNota}</label>
                <textarea id="nota" name="nota" rows={versoPredisposto ? 8 : 4} required={versoPredisposto} />
                <span className="aiuto">{aiuto}</span>
              </div>
              <div className="campo">
                <label htmlFor="allegato">Allegato</label>
                <input id="allegato" name="allegato" type="file" />
                <span className="aiuto">Facoltativo, fino a 3 MB{versoPredisposto ? ": viene inviato insieme alla risposta" : ""}.</span>
              </div>
            </ModuloAzione>
          )}
        </section>
      </div>
    </>
  );
}
