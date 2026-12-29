import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { richiediRuolo } from "@/lib/sessione";
import { serviziAttivi } from "@/lib/dati";
import { sql } from "@/lib/db";
import { RUOLO } from "@/lib/dominio";
import { Testata } from "@/components/Pagina";
import { ModuloProtocollo } from "../ModuloProtocollo";

export const metadata: Metadata = { title: "Protocollo" };

export default async function Protocollo({ params }: { params: Promise<{ tipo: string }> }) {
  await richiediRuolo(RUOLO.PROTOCOLLATORE);
  const { tipo } = await params;
  if (tipo !== "ingresso" && tipo !== "uscita") notFound();
  const [servizi, uffici] = await Promise.all([serviziAttivi(), sql<{ id: number; nome: string }[]>`select id, nome from uffici where abilitato order by nome`]);
  return (
    <>
      <Testata titolo={tipo === "ingresso" ? "Protocollo in ingresso" : "Protocollo in uscita"} />
      <div className="contenuto">
        <ModuloProtocollo tipo={tipo === "ingresso" ? 0 : 1} servizi={servizi} uffici={uffici} />
      </div>
    </>
  );
}
