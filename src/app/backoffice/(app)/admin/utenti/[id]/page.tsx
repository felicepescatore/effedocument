import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { sql } from "@/lib/db";
import { richiediRuolo } from "@/lib/sessione";
import { RUOLO, STATI, dataIt, maiuscola, protocolloCompleto } from "@/lib/dominio";
import { sigla } from "@/lib/dati";
import { Testata } from "@/components/Pagina";
import { Icona, Protocollo } from "@/components/icone";

export const metadata: Metadata = { title: "Utente" };

export default async function Utente({ params }: { params: Promise<{ id: string }> }) {
  await richiediRuolo(RUOLO.AMMINISTRATORE);
  const id = Number((await params).id) || 0;
  const [u] = await sql<{ nome: string; cognome: string; email: string; telefono: string }[]>`select nome, cognome, email, telefono from utenti where id = ${id}`;
  if (!u) notFound();
  const [docs, s] = await Promise.all([sql<{ id: number; protocollo: number; protocollo_tipo: number; data: string; servizio: string; stato: number }[]>`
    select d.id, d.protocollo, d.protocollo_tipo, d.data, s.nome servizio,
      (select stato from assegnazioni a where a.id_documento = d.id order by a.id desc limit 1) stato
    from documenti d join servizi s on s.id = d.id_servizio where d.id_utente = ${id} order by d.id desc`, sigla()]);
  return (
    <>
      <Testata titolo={`${u.nome} ${u.cognome}`.trim() || u.email} azioni={<Link className="bottone secondario" href="/backoffice/admin/utenti"><Icona nome="freccia-sinistra" />Torna agli utenti</Link>} />
      <div className="contenuto">
        <section className="pannello pannello-stretto">
          <dl className="riepilogo"><dt>Email</dt><dd>{u.email}</dd><dt>Telefono</dt><dd>{u.telefono || "—"}</dd><dt>Documenti</dt><dd>{docs.length}</dd></dl>
          <div className="scroll-tabella" tabIndex={0} role="region" aria-label="Tabella, scorrevole in orizzontale">
            <table className="dati">
              <thead><tr><th>Protocollo</th><th>Data</th><th>Servizio</th><th>Stato</th></tr></thead>
              <tbody>
                {docs.map((d) => <tr key={d.id}><td><Protocollo numero={protocolloCompleto(s, d.protocollo, d.data)} tipo={d.protocollo_tipo} /></td><td>{dataIt(d.data)}</td><td>{d.servizio}</td><td><span className="stato">{maiuscola(STATI[d.stato] ?? "")}</span></td></tr>)}
                {docs.length === 0 && <tr><td className="vuoto" colSpan={4}>Nessun documento.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </>
  );
}
