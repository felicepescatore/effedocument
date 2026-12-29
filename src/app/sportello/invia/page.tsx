import type { Metadata } from "next";
import Link from "next/link";
import { serviziAttivi, tipologie } from "@/lib/dati";
import { PassiGuida } from "@/components/PassiGuida";
import { Icona } from "@/components/icone";

export const metadata: Metadata = { title: "Invia un documento" };
export const dynamic = "force-dynamic";

export default async function Passo1() {
  const [tip, servizi] = await Promise.all([tipologie(), serviziAttivi()]);
  return (
    <>
      <PassiGuida attivo={1} />
      <h1>A quale servizio è rivolta la richiesta?</h1>
      <p className="fo-intro">Scegli il servizio: la richiesta arriva direttamente all&apos;ufficio che se ne occupa.</p>
      {tip.map((t) => {
        const lista = servizi.filter((s) => s.id_padre === t.id);
        return (
          <section className="area" key={t.id}>
            <h2><Icona nome="cartella" />{t.nome}</h2>
            {lista.length === 0 ? <p className="vuoto">Nessun servizio disponibile in quest&apos;area.</p> : (
              <div className="servizi">
                {lista.map((s) => <Link key={s.id} className="servizio" href={`/sportello/invia/${s.id}`}><span>{s.nome}</span><Icona nome="freccia-destra" /></Link>)}
              </div>
            )}
          </section>
        );
      })}
      {tip.length === 0 && <p className="vuoto">Al momento non ci sono servizi attivi.</p>}
    </>
  );
}
