import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { sql } from "@/lib/db";
import { PassiGuida } from "@/components/PassiGuida";
import { ModuloRichiesta } from "./ModuloRichiesta";

export const metadata: Metadata = { title: "Compila la richiesta" };

export default async function Passo2({ params }: { params: Promise<{ servizio: string }> }) {
  const id = Number((await params).servizio);
  if (!Number.isInteger(id)) notFound();
  const [s] = await sql<{ nome: string; tipologia: string; ufficio: string | null }[]>`
    select s.nome, t.nome as tipologia, u.nome as ufficio from servizi s join servizi t on t.id = s.id_padre left join uffici u on u.id = s.id_ufficio
    where s.id = ${id} and s.abilitato and t.abilitato`;
  if (!s) notFound();
  return (
    <>
      <PassiGuida attivo={2} />
      <div className="scheda-guida">
        <h1>Compila la richiesta</h1>
        <dl className="riepilogo">
          <dt>Servizio</dt><dd>{s.nome}</dd>
          <dt>Area</dt><dd>{s.tipologia}</dd>
          {s.ufficio && <><dt>Ufficio</dt><dd>{s.ufficio}</dd></>}
        </dl>
        <ModuloRichiesta servizio={id} />
      </div>
    </>
  );
}
