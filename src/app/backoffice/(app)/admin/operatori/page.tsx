import type { Metadata } from "next";
import Link from "next/link";
import { sql } from "@/lib/db";
import { richiediRuolo } from "@/lib/sessione";
import { RUOLO, RUOLI, maiuscola } from "@/lib/dominio";
import { Testata, Messaggio } from "@/components/Pagina";
import { Icona } from "@/components/icone";
import { Attivo, Interruttore, Modifica } from "@/components/admin";

export const metadata: Metadata = { title: "Operatori" };

export default async function Operatori({ searchParams }: { searchParams: Promise<{ fatto?: string }> }) {
  const io = await richiediRuolo(RUOLO.AMMINISTRATORE);
  const ops = await sql<{ id: number; nome: string; cognome: string; login: string; email: string; ruolo: number; abilitato: boolean; cambio_password: boolean; servizi: string | null }[]>`
    select o.id, o.nome, o.cognome, o.login, o.email, o.ruolo, o.abilitato, o.cambio_password,
      (select string_agg(s.nome, ', ' order by s.nome) from servizi_operatori so join servizi s on s.id = so.id_servizio where so.id_operatore = o.id) servizi
    from operatori o order by o.ruolo, o.cognome, o.nome`;
  return (
    <>
      <Testata titolo="Operatori" azioni={<Link className="bottone" href="/backoffice/admin/operatori/nuovo"><Icona nome="piu" />Nuovo operatore</Link>} />
      <div className="contenuto">
        {(await searchParams).fatto && <Messaggio>Operatore salvato.</Messaggio>}
        <div className="scroll-tabella" tabIndex={0} role="region" aria-label="Tabella, scorrevole in orizzontale">
          <table className="dati">
            <thead><tr><th>Operatore</th><th>Nome utente</th><th>Ruolo</th><th>Servizi</th><th>Stato</th><th><span className="nascosto">Azioni</span></th></tr></thead>
            <tbody>
              {ops.map((o) => (
                <tr key={o.id} className={o.abilitato ? "" : "disattivo"}>
                  <td><strong>{`${o.nome} ${o.cognome}`.trim()}</strong>{o.email && <span className="sotto">{o.email}</span>}</td>
                  <td>{o.login}</td>
                  <td>{maiuscola(RUOLI[o.ruolo])}</td>
                  <td className="a-capo">{o.servizi ?? <span className="sotto">—</span>}</td>
                  <td><Attivo si={o.abilitato} />{o.cambio_password && <span className="sotto">password temporanea</span>}</td>
                  <td><span className="azioni-riga"><Modifica href={`/backoffice/admin/operatori/${o.id}`} />{o.id !== io.id && <Interruttore tabella="operatori" id={o.id} attivo={o.abilitato} percorso="/backoffice/admin/operatori" />}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
