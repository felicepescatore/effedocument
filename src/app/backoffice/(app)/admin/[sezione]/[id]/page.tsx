import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { sql } from "@/lib/db";
import { richiediRuolo } from "@/lib/sessione";
import { RUOLO } from "@/lib/dominio";
import { SEZIONI } from "@/lib/extra";
import { serviziAttivi } from "@/lib/dati";
import { Testata } from "@/components/Pagina";
import { ModuloAzione } from "@/components/ModuloAzione";
import { salvaExtra } from "../../azioni";

export const metadata: Metadata = { title: "Modifica" };

type E = { id: number; titolo: string; breve: string; testo: string; id_servizio: number | null; abilitato: boolean; data: string };

export default async function VoceExtra({ params }: { params: Promise<{ sezione: string; id: string }> }) {
  await richiediRuolo(RUOLO.AMMINISTRATORE);
  const { sezione, id } = await params;
  if (sezione !== "avvisi" && sezione !== "faq") notFound();
  const tipo = SEZIONI[sezione].tipo;
  const nuovo = id === "nuovo";
  const [e] = nuovo ? [{ id: 0, titolo: "", breve: "", testo: "", id_servizio: null, abilitato: true, data: new Date().toISOString().slice(0, 10) } as E]
    : await sql<E[]>`select id, titolo, breve, testo, id_servizio, abilitato, data from extra where id = ${Number(id) || 0} and tipo = ${tipo}`;
  if (!e) notFound();
  const servizi = await serviziAttivi();
  return (
    <>
      <Testata titolo={nuovo ? (tipo ? "Nuova domanda frequente" : "Nuovo avviso") : "Modifica"} />
      <div className="contenuto">
        <section className="pannello pannello-stretto">
          <ModuloAzione azione={salvaExtra} pulsante="Salva" annulla={`/backoffice/admin/${sezione}`}>
            <input type="hidden" name="tipo" value={tipo} />
            {!nuovo && <input type="hidden" name="id" value={e.id} />}
            <div className="campo"><label htmlFor="titolo">{tipo ? "Domanda" : "Titolo"}</label><input id="titolo" name="titolo" type="text" maxLength={200} defaultValue={e.titolo} required /></div>
            <div className="campo"><label htmlFor="breve">In breve</label><input id="breve" name="breve" type="text" maxLength={200} defaultValue={e.breve} /><span className="aiuto">Una riga che compare sotto il titolo.</span></div>
            <div className="campo"><label htmlFor="testo">{tipo ? "Risposta" : "Testo"}</label><textarea id="testo" name="testo" rows={8} defaultValue={e.testo} required /></div>
            <div className="campi-2">
              <div className="campo">
                <label htmlFor="servizio">Servizio</label>
                <select id="servizio" name="servizio" defaultValue={e.id_servizio ?? ""}>
                  <option value="">Tutti i servizi</option>
                  {servizi.map((s) => <option key={s.id} value={s.id}>{s.nome} ({s.tipologia})</option>)}
                </select>
              </div>
              <div className="campo"><label htmlFor="data">Data</label><input id="data" name="data" type="date" defaultValue={e.data} /></div>
            </div>
            <label className="scelta"><input type="checkbox" name="abilitato" defaultChecked={e.abilitato} />Pubblicato sullo sportello</label>
          </ModuloAzione>
        </section>
      </div>
    </>
  );
}
