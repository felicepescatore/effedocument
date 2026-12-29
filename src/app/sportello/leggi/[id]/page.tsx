import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { leggiExtra, sezioneDiTipo, SEZIONI } from "@/lib/extra";
import { dataIt } from "@/lib/dominio";
import { Icona } from "@/components/icone";

type P = Promise<{ id: string }>;

export async function generateMetadata({ params }: { params: P }): Promise<Metadata> {
  const e = await leggiExtra(Number((await params).id));
  return { title: e?.titolo ?? "Sportello" };
}

export default async function Leggi({ params }: { params: P }) {
  const e = await leggiExtra(Number((await params).id));
  if (!e) notFound();
  const sez = sezioneDiTipo(e.tipo);
  return (
    <article className="lettura">
      <Link className="indietro" href={`/sportello/${sez}`}><Icona nome="freccia-sinistra" />{SEZIONI[sez].titolo}</Link>
      <h1>{e.titolo}</h1>
      <p className="sotto">{dataIt(e.data)}{e.servizio ? `, ${e.servizio}` : ""}</p>
      {e.breve && <p className="sommario-lettura">{e.breve}</p>}
      <div className="testo-lettura">{e.testo}</div>
    </article>
  );
}
