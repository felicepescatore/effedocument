import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { sigla } from "@/lib/dati";
import { protocolloCompleto } from "@/lib/dominio";
import { PassiGuida } from "@/components/PassiGuida";
import { Protocollo } from "@/components/icone";

export const metadata: Metadata = { title: "Richiesta registrata", robots: { index: false } };

export default async function Passo3({ searchParams }: { searchParams: Promise<{ n?: string; a?: string }> }) {
  const sp = await searchParams;
  const n = Number(sp.n), a = Number(sp.a);
  if (!Number.isInteger(n) || n < 1) redirect("/sportello/invia");
  const s = await sigla();
  return (
    <>
      <PassiGuida attivo={3} />
      <div className="scheda-guida conferma">
        <h1>Richiesta registrata</h1>
        <p>Questo è il numero di protocollo della tua richiesta. Annotalo: ti servirà per seguirne l&apos;andamento.</p>
        <Protocollo numero={protocolloCompleto(s, n, Number.isInteger(a) && a > 2000 ? a : new Date().getFullYear())} grande />
        <div className="conferma-azioni">
          <Link className="bottone secondario" href="/sportello">Torna allo sportello</Link>
        </div>
      </div>
    </>
  );
}
