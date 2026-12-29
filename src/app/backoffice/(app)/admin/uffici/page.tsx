import type { Metadata } from "next";
import Link from "next/link";
import { sql } from "@/lib/db";
import { richiediRuolo } from "@/lib/sessione";
import { RUOLO } from "@/lib/dominio";
import { Testata, Messaggio } from "@/components/Pagina";
import { Icona } from "@/components/icone";
import { Attivo, Interruttore, Modifica } from "@/components/admin";

export const metadata: Metadata = { title: "Uffici" };

export default async function Uffici({ searchParams }: { searchParams: Promise<{ fatto?: string }> }) {
  await richiediRuolo(RUOLO.AMMINISTRATORE);
  const uffici = await sql<{ id: number; nome: string; descrizione: string; abilitato: boolean; servizi: number }[]>`
    select u.*, (select count(*)::int from servizi s where s.id_ufficio = u.id) servizi from uffici u order by u.nome`;
  return (
    <>
      <Testata titolo="Uffici" azioni={<Link className="bottone" href="/backoffice/admin/uffici/nuovo"><Icona nome="piu" />Nuovo ufficio</Link>} />
      <div className="contenuto">
        {(await searchParams).fatto && <Messaggio>Ufficio salvato.</Messaggio>}
        <div className="scroll-tabella" tabIndex={0} role="region" aria-label="Tabella, scorrevole in orizzontale">
          <table className="dati">
            <thead><tr><th>Nome</th><th>Descrizione</th><th>Servizi</th><th>Stato</th><th><span className="nascosto">Azioni</span></th></tr></thead>
            <tbody>
              {uffici.length === 0 && <tr><td className="vuoto" colSpan={5}>Nessun ufficio: inserisci il primo.</td></tr>}
              {uffici.map((u) => (
                <tr key={u.id} className={u.abilitato ? "" : "disattivo"}>
                  <td><strong>{u.nome}</strong></td><td className="a-capo">{u.descrizione}</td><td>{u.servizi}</td><td><Attivo si={u.abilitato} /></td>
                  <td><span className="azioni-riga"><Modifica href={`/backoffice/admin/uffici/${u.id}`} /><Interruttore tabella="uffici" id={u.id} attivo={u.abilitato} percorso="/backoffice/admin/uffici" /></span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
