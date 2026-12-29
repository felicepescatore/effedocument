import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { sigla } from "@/lib/dati";
import { protocolloCompleto } from "@/lib/dominio";
import { PassiGuida } from "@/components/PassiGuida";
import { Icona, Protocollo } from "@/components/icone";

export const metadata: Metadata = { title: "Richiesta registrata", robots: { index: false } };

export default async function Passo3({ searchParams }: { searchParams: Promise<{ n?: string }> }) {
  const n = Number((await searchParams).n);
  if (!Number.isInteger(n) || n < 1) redirect("/sportello/invia");
  const s = await sigla();
  return (
    <>
      <PassiGuida attivo={3} />
      <div className="scheda-guida conferma">
        <h1>Richiesta registrata</h1>
        <p>Questo è il numero di protocollo della tua richiesta. Annotalo: ti servirà per seguirla con l&apos;ufficio.</p>
        <Protocollo numero={protocolloCompleto(s, n)} grande />
        <div className="conferma-azioni">
          <a className="bottone" href={`/barcode/${n}`} target="_blank"><Icona nome="codice-barre" />Stampa il codice a barre</a>
          <Link className="bottone secondario" href="/sportello">Torna allo sportello</Link>
        </div>
      </div>
    </>
  );
}
