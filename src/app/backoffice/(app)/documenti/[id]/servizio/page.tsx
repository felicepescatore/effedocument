import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { richiediRuolo, RUOLI_DOCUMENTI } from "@/lib/sessione";
import { documento, serviziAttivi, sigla, puoVedere } from "@/lib/dati";
import { puoCambiareServizio } from "@/lib/dominio";
import { Testata, Messaggio } from "@/components/Pagina";
import { ModuloAzione } from "@/components/ModuloAzione";
import { RiepilogoDocumento } from "@/components/SchedaDocumento";
import { cambiaServizio } from "../../azioni";

export const metadata: Metadata = { title: "Cambia servizio" };

export default async function Servizio({ params }: { params: Promise<{ id: string }> }) {
  const op = await richiediRuolo(...RUOLI_DOCUMENTI);
  const id = Number((await params).id);
  if (!Number.isInteger(id) || !(await puoVedere(op, id))) notFound();
  const [d, s, servizi] = await Promise.all([documento(id), sigla(), serviziAttivi()]);
  if (!d) notFound();
  const gruppi = Map.groupBy(servizi, (x) => x.tipologia);
  return (
    <>
      <Testata titolo="Sposta a un altro servizio" />
      <div className="contenuto">
        <section className="pannello pannello-stretto">
          <RiepilogoDocumento d={d} sigla={s} />
          {!puoCambiareServizio(op, d) ? <Messaggio tipo="errore">Non puoi cambiare il servizio di questo documento nello stato attuale.</Messaggio> : (
            <ModuloAzione azione={cambiaServizio} pulsante="Sposta il documento" annulla="/backoffice/documenti">
              <input type="hidden" name="id" value={id} />
              <div className="campo">
                <label htmlFor="servizio">Nuovo servizio</label>
                <select id="servizio" name="servizio" required defaultValue={d.id_servizio}>
                  {[...gruppi].map(([t, lista]) => (
                    <optgroup key={t} label={t}>{lista.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}</optgroup>
                  ))}
                </select>
                <span className="aiuto">Il documento passa al responsabile del nuovo servizio.</span>
              </div>
            </ModuloAzione>
          )}
        </section>
      </div>
    </>
  );
}
