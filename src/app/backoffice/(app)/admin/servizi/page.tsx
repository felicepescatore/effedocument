import type { Metadata } from "next";
import Link from "next/link";
import { sql } from "@/lib/db";
import { richiediRuolo } from "@/lib/sessione";
import { RUOLO, WORKFLOW, maiuscola } from "@/lib/dominio";
import { Testata, Messaggio } from "@/components/Pagina";
import { Icona } from "@/components/icone";
import { Attivo, Interruttore, Modifica } from "@/components/admin";

export const metadata: Metadata = { title: "Servizi" };

type Riga = { id: number; nome: string; id_padre: number | null; workflow: number; abilitato: boolean; ufficio: string | null; responsabile: string | null; operatori: number };

export default async function Servizi({ searchParams }: { searchParams: Promise<{ fatto?: string }> }) {
  await richiediRuolo(RUOLO.AMMINISTRATORE);
  const righe = await sql<Riga[]>`
    select s.id, s.nome, s.id_padre, s.workflow, s.abilitato, u.nome ufficio,
      (select string_agg(trim(o.nome || ' ' || o.cognome), ', ') from servizi_operatori so join operatori o on o.id = so.id_operatore where so.id_servizio = s.id and o.ruolo = 1 and o.abilitato) responsabile,
      (select count(*)::int from servizi_operatori so where so.id_servizio = s.id) operatori
    from servizi s left join uffici u on u.id = s.id_ufficio order by s.nome`;
  const tipologie = righe.filter((r) => r.id_padre === null);
  const P = "/backoffice/admin/servizi";
  return (
    <>
      <Testata titolo="Servizi" azioni={<>
        <Link className="bottone" href={`${P}/nuovo`}><Icona nome="piu" />Nuovo servizio</Link>
        <Link className="bottone secondario" href={`${P}/nuovo?tipologia=1`}><Icona nome="cartella" />Nuova tipologia</Link>
      </>} />
      <div className="contenuto">
        {(await searchParams).fatto && <Messaggio>Servizio salvato.</Messaggio>}
        <p className="sotto" style={{ marginBottom: 16 }}>Le tipologie raggruppano i servizi e ne decidono il workflow. Sullo sportello compaiono solo i servizi attivi di tipologie attive.</p>
        {tipologie.length === 0 && <section className="pannello"><p className="vuoto">Nessuna tipologia: crea la prima, poi i servizi che contiene.</p></section>}
        {tipologie.map((t) => {
          const figli = righe.filter((r) => r.id_padre === t.id);
          return (
            <section className="pannello" key={t.id}>
              <div className="dettaglio-testa">
                <h2 style={{ margin: 0 }}>{t.nome}</h2>
                <span className="sotto">workflow {WORKFLOW[t.workflow]}</span>
                <Attivo si={t.abilitato} />
                <span className="azioni-riga" style={{ marginLeft: "auto" }}>
                  <Modifica href={`${P}/${t.id}`} /><Interruttore tabella="servizi" id={t.id} attivo={t.abilitato} percorso={P} />
                </span>
              </div>
              <div className="scroll-tabella" tabIndex={0} role="region" aria-label="Tabella, scorrevole in orizzontale">
                <table className="dati">
                  <thead><tr><th>Servizio</th><th>Ufficio</th><th>Responsabile</th><th>Operatori</th><th>Stato</th><th><span className="nascosto">Azioni</span></th></tr></thead>
                  <tbody>
                    {figli.length === 0 && <tr><td className="vuoto" colSpan={6}>Nessun servizio in questa tipologia. <Link href={`${P}/nuovo?padre=${t.id}`}>Aggiungine uno</Link></td></tr>}
                    {figli.map((s) => (
                      <tr key={s.id} className={s.abilitato ? "" : "disattivo"}>
                        <td><strong>{s.nome}</strong></td>
                        <td>{s.ufficio ?? <span className="sotto">nessuno</span>}</td>
                        <td>{s.responsabile ?? <span className="sotto">nessuno: i documenti restano da assegnare</span>}</td>
                        <td>{s.operatori}</td>
                        <td><Attivo si={s.abilitato} /></td>
                        <td><span className="azioni-riga"><Modifica href={`${P}/${s.id}`} /><Interruttore tabella="servizi" id={s.id} attivo={s.abilitato} percorso={P} /></span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="sotto">{maiuscola(WORKFLOW[t.workflow])}: {t.workflow ? "dopo la validazione serve l'autorizzazione del supervisore." : "il responsabile valida la risposta e il collaboratore chiude la pratica."}</p>
            </section>
          );
        })}
      </div>
    </>
  );
}
