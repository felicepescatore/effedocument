import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { sql } from "@/lib/db";
import { SEZIONI, extraServizio } from "@/lib/extra";
import { dataIt } from "@/lib/dominio";
import { Icona } from "@/components/icone";

export const metadata: Metadata = { title: "Per servizio" };

export default async function PerServizio({ params }: { params: Promise<{ sezione: string; id: string }> }) {
  const { sezione, id } = await params;
  if (!(sezione in SEZIONI) || !Number.isInteger(Number(id))) notFound();
  const sez = SEZIONI[sezione as keyof typeof SEZIONI];
  const [s] = await sql<{ nome: string }[]>`select nome from servizi where id = ${Number(id)} and abilitato`;
  if (!s) notFound();
  const voci = await extraServizio(sez.tipo, Number(id));
  return (
    <div className="lettura">
      <Link className="indietro" href={`/sportello/${sezione}`}><Icona nome="freccia-sinistra" />{sez.titolo}</Link>
      <h1>{s.nome}</h1>
      <section className="elenco">
        {voci.length === 0 ? <p className="vuoto">Per questo servizio non c&apos;è nulla di pubblicato.</p> : (
          <ul>{voci.map((e) => <li key={e.id}><Link href={`/sportello/leggi/${e.id}`}>{e.titolo}</Link><small>{dataIt(e.data)}</small>{e.breve && <span className="sotto">{e.breve}</span>}</li>)}</ul>
        )}
      </section>
    </div>
  );
}
