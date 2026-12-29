import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SEZIONI, serviziConConteggio, ultimiExtra } from "@/lib/extra";
import { ElencoExtra } from "@/components/ElencoExtra";

type P = Promise<{ sezione: string }>;

export async function generateMetadata({ params }: { params: P }): Promise<Metadata> {
  const s = SEZIONI[(await params).sezione as keyof typeof SEZIONI];
  return { title: s?.titolo ?? "Sportello" };
}

export default async function Sezione({ params }: { params: P }) {
  const chiave = (await params).sezione;
  if (!(chiave in SEZIONI)) notFound();
  const sez = SEZIONI[chiave as keyof typeof SEZIONI];
  const avvisi = sez.tipo === 0;
  const [ultimi, servizi] = await Promise.all([ultimiExtra(sez.tipo, 10), serviziConConteggio(sez.tipo)]);
  const gruppi = Map.groupBy(servizi, (s) => s.tipologia);
  return (
    <>
      <div className="fo-intro">
        <h1>{sez.titolo}</h1>
        <p>{avvisi ? "Le comunicazioni pubblicate dagli uffici, divise per servizio." : "Le risposte alle domande più comuni, divise per servizio. Se non trovi la tua, invia una richiesta."}</p>
      </div>
      <div className="elenchi">
        <ElencoExtra titolo={avvisi ? "Gli ultimi pubblicati" : "Le ultime aggiunte"} voci={ultimi} vuoto="Per ora non c'è nulla di pubblicato." />
        <section className="elenco">
          <h2>Per servizio</h2>
          {[...gruppi].map(([t, lista]) => (
            <div className="area-extra" key={t}>
              <strong>{t}</strong>
              <ul>{lista.map((s) => <li key={s.id}><Link href={`/sportello/${chiave}/servizio/${s.id}`}>{s.nome}</Link><small>{s.totale}</small></li>)}</ul>
            </div>
          ))}
          {gruppi.size === 0 && <p className="vuoto">Nessun servizio attivo.</p>}
        </section>
      </div>
    </>
  );
}
