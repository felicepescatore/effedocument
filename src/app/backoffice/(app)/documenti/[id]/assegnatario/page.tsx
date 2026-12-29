import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { richiediRuolo, RUOLI_DOCUMENTI } from "@/lib/sessione";
import { collaboratoriServizio, documento, nomeOperatore, sigla, puoVedere } from "@/lib/dati";
import { puoCambiareAssegnatario } from "@/lib/dominio";
import { Testata, Messaggio } from "@/components/Pagina";
import { ModuloAzione } from "@/components/ModuloAzione";
import { RiepilogoDocumento } from "@/components/SchedaDocumento";
import { cambiaAssegnatario } from "../../azioni";

export const metadata: Metadata = { title: "Cambia operatore" };

export default async function Assegnatario({ params }: { params: Promise<{ id: string }> }) {
  const op = await richiediRuolo(...RUOLI_DOCUMENTI);
  const id = Number((await params).id);
  if (!Number.isInteger(id) || !(await puoVedere(op, id))) notFound();
  const [d, s] = await Promise.all([documento(id), sigla()]);
  if (!d) notFound();
  const collaboratori = await collaboratoriServizio(d.id_servizio);
  return (
    <>
      <Testata titolo="Assegna a un collaboratore" />
      <div className="contenuto">
        <section className="pannello pannello-stretto">
          <RiepilogoDocumento d={d} sigla={s} />
          {!puoCambiareAssegnatario(op, d) ? <Messaggio tipo="errore">Puoi riassegnare solo i documenti che hai in carico e che non sono ancora in lavorazione.</Messaggio>
            : collaboratori.length === 0 ? <Messaggio tipo="info">Il servizio {d.servizio} non ha collaboratori: chiedi all&apos;amministratore di assegnarne uno.</Messaggio>
            : (
              <ModuloAzione azione={cambiaAssegnatario} pulsante="Assegna" annulla="/backoffice/documenti">
                <input type="hidden" name="id" value={id} />
                <div className="campo">
                  <label htmlFor="operatore">Collaboratore</label>
                  <select id="operatore" name="operatore" required defaultValue="">
                    <option value="" disabled>Scegli</option>
                    {collaboratori.map((c) => <option key={c.id} value={c.id}>{nomeOperatore(c)}</option>)}
                  </select>
                  <span className="aiuto">Il documento resta nello stato attuale e passa al collaboratore scelto.</span>
                </div>
              </ModuloAzione>
            )}
        </section>
      </div>
    </>
  );
}
