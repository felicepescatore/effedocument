import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { sql } from "@/lib/db";
import { richiediRuolo } from "@/lib/sessione";
import { RUOLO, dataIt } from "@/lib/dominio";
import { SEZIONI } from "@/lib/extra";
import { Testata, Messaggio } from "@/components/Pagina";
import { Icona } from "@/components/icone";
import { Elimina, Interruttore, Modifica } from "@/components/admin";

type P = Promise<{ sezione: string }>;
export async function generateMetadata({ params }: { params: P }): Promise<Metadata> {
  return { title: SEZIONI[(await params).sezione as keyof typeof SEZIONI]?.titolo ?? "Amministrazione" };
}

export default async function ElencoExtra({ params, searchParams }: { params: P; searchParams: Promise<{ fatto?: string; mostra?: string }> }) {
  await richiediRuolo(RUOLO.AMMINISTRATORE);
  const { sezione } = await params;
  if (sezione !== "avvisi" && sezione !== "faq") notFound();
  const sez = SEZIONI[sezione];
  const sp = await searchParams;
  const mostra = sp.mostra === "nascosti" ? false : sp.mostra === "tutti" ? null : true;
  const voci = await sql<{ id: number; titolo: string; data: string; abilitato: boolean; servizio: string | null }[]>`
    select e.id, e.titolo, e.data, e.abilitato, s.nome servizio from extra e left join servizi s on s.id = e.id_servizio
    where e.tipo = ${sez.tipo} ${mostra === null ? sql`` : sql`and e.abilitato = ${mostra}`} order by e.data desc, e.id desc`;
  const P = `/backoffice/admin/${sezione}`;
  return (
    <>
      <Testata titolo={sez.titolo} azioni={<Link className="bottone" href={`${P}/nuovo`}><Icona nome="piu" />{sez.tipo ? "Nuova domanda" : "Nuovo avviso"}</Link>} />
      <div className="contenuto">
        {sp.fatto && <Messaggio>{sez.tipo ? "Domanda salvata." : "Avviso salvato."}</Messaggio>}
        <div className="filtri">
          <Link className={`bottone piccolo-btn ${mostra === true ? "" : "secondario"}`} href={P}>Pubblicati</Link>
          <Link className={`bottone piccolo-btn ${mostra === false ? "" : "secondario"}`} href={`${P}?mostra=nascosti`}>Nascosti</Link>
          <Link className={`bottone piccolo-btn ${mostra === null ? "" : "secondario"}`} href={`${P}?mostra=tutti`}>Tutti</Link>
        </div>
        <div className="scroll-tabella" tabIndex={0} role="region" aria-label="Tabella, scorrevole in orizzontale">
          <table className="dati">
            <thead><tr><th>{sez.tipo ? "Domanda" : "Titolo"}</th><th>Servizio</th><th>Data</th><th>Stato</th><th><span className="nascosto">Azioni</span></th></tr></thead>
            <tbody>
              {voci.length === 0 && <tr><td className="vuoto" colSpan={5}>Niente da mostrare qui.</td></tr>}
              {voci.map((e) => (
                <tr key={e.id} className={e.abilitato ? "" : "disattivo"}>
                  <td className="a-capo"><strong>{e.titolo}</strong></td><td>{e.servizio ?? <span className="sotto">tutti</span>}</td><td>{dataIt(e.data)}</td>
                  <td>{e.abilitato ? <span className="etichetta-si">Pubblicato</span> : <span className="etichetta-no">Nascosto</span>}</td>
                  <td><span className="azioni-riga"><Modifica href={`${P}/${e.id}`} /><Interruttore tabella="extra" id={e.id} attivo={e.abilitato} percorso={P} /><Elimina id={e.id} percorso={P} /></span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
