import type { Metadata } from "next";
import { notFound } from "next/navigation";
import bwipjs from "bwip-js/node";
import { configurazione } from "@/lib/dati";
import { protocolloCompleto } from "@/lib/dominio";
import { Stampa } from "./Stampa";

export const metadata: Metadata = { title: "Codice a barre", robots: { index: false } };

/** Etichetta con il codice a barre EAN-13 del protocollo (il numero completato a 12 cifre), da stampare e applicare al documento. */
export default async function Barcode({ params }: { params: Promise<{ numero: string }> }) {
  const { numero } = await params;
  if (!/^\d{1,12}$/.test(numero)) notFound();
  const conf = await configurazione();
  const svg = bwipjs.toSVG({ bcid: "ean13", text: numero.padStart(12, "0"), includetext: true, textxalign: "center", scale: 3, height: 16 });
  return (
    <main className="etichetta-barcode">
      <p className="sotto">{conf.ente}</p>
      <h1 className="etichetta-prot">Protocollo <strong>{protocolloCompleto(conf.ente_sigla, Number(numero))}</strong></h1>
      <div className="barcode" dangerouslySetInnerHTML={{ __html: svg }} />
      <Stampa />
    </main>
  );
}
