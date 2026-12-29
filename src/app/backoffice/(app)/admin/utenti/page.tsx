import type { Metadata } from "next";
import Link from "next/link";
import { sql } from "@/lib/db";
import { richiediRuolo } from "@/lib/sessione";
import { RUOLO } from "@/lib/dominio";
import { Testata } from "@/components/Pagina";
import { Icona } from "@/components/icone";

export const metadata: Metadata = { title: "Utenti" };

export default async function Utenti({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await richiediRuolo(RUOLO.AMMINISTRATORE);
  const q = ((await searchParams).q ?? "").trim();
  const like = `%${q.replace(/[\\%_]/g, (c) => "\\" + c)}%`;
  const utenti = await sql<{ id: number; nome: string; cognome: string; email: string; telefono: string; documenti: number }[]>`
    select u.*, (select count(*)::int from documenti d where d.id_utente = u.id) documenti from utenti u
    ${q ? sql`where u.nome ilike ${like} or u.cognome ilike ${like} or u.email ilike ${like}` : sql``}
    order by u.cognome, u.nome limit 300`;
  return (
    <>
      <Testata titolo="Utenti" />
      <div className="contenuto">
        <p className="sotto" style={{ marginBottom: 12 }}>Cittadini e organizzazioni che hanno inviato o ricevuto almeno un documento. Vengono aggiunti da soli alla protocollazione.</p>
        <form className="filtri" method="get">
          <label htmlFor="q" className="nascosto">Cerca</label>
          <input id="q" name="q" type="search" defaultValue={q} placeholder="Nome, cognome o email" />
          <button type="submit"><Icona nome="cerca" />Cerca</button>
        </form>
        <div className="scroll-tabella" tabIndex={0} role="region" aria-label="Tabella, scorrevole in orizzontale">
          <table className="dati">
            <thead><tr><th>Nome</th><th>Email</th><th>Telefono</th><th className="num">Documenti</th><th><span className="nascosto">Azioni</span></th></tr></thead>
            <tbody>
              {utenti.length === 0 && <tr><td className="vuoto" colSpan={5}>Nessun utente{q ? " trovato" : ""}.</td></tr>}
              {utenti.map((u) => (
                <tr key={u.id}>
                  <td><strong>{`${u.nome} ${u.cognome}`.trim() || "—"}</strong></td><td>{u.email}</td><td>{u.telefono || "—"}</td><td className="num">{u.documenti}</td>
                  <td><Link className="azione-ico" href={`/backoffice/admin/utenti/${u.id}`} title="Dettagli"><Icona nome="occhio" titolo="Dettagli" /></Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
