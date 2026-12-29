import type { Metadata } from "next";
import Link from "next/link";
import { cercaExtra } from "@/lib/extra";
import { dataIt } from "@/lib/dominio";

export const metadata: Metadata = { title: "Cerca nelle domande frequenti" };

export default async function Cerca({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = ((await searchParams).q ?? "").trim().slice(0, 100);
  const voci = q.length >= 2 ? await cercaExtra(q) : [];
  return (
    <div className="lettura">
      <h1>Cerca nelle domande frequenti</h1>
      <form className="filtri" action="/sportello/cerca" method="get" role="search">
        <label htmlFor="q" className="nascosto">Parole da cercare</label>
        <input id="q" name="q" type="search" defaultValue={q} placeholder="Ad esempio: allegati" />
        <button type="submit">Cerca</button>
      </form>
      {q.length >= 2 && (
        <section className="elenco">
          <h2>{voci.length === 0 ? `Nessun risultato per "${q}"` : `${voci.length} ${voci.length === 1 ? "risultato" : "risultati"} per "${q}"`}</h2>
          {voci.length === 0 ? <p className="vuoto">Prova con un&apos;altra parola, oppure <Link href="/sportello/invia">invia una richiesta</Link>.</p> : (
            <ul>{voci.map((e) => <li key={e.id}><Link href={`/sportello/leggi/${e.id}`}>{e.titolo}</Link><small>{dataIt(e.data)}</small></li>)}</ul>
          )}
        </section>
      )}
    </div>
  );
}
