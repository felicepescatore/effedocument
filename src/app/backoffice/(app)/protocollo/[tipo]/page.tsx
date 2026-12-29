import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { richiediRuolo } from "@/lib/sessione";
import { serviziAttivi } from "@/lib/dati";
import { RUOLO } from "@/lib/dominio";
import { Testata } from "@/components/Pagina";
import { ModuloProtocollo } from "../ModuloProtocollo";

export const metadata: Metadata = { title: "Protocollo" };

export default async function Protocollo({ params }: { params: Promise<{ tipo: string }> }) {
  await richiediRuolo(RUOLO.PROTOCOLLATORE);
  const { tipo } = await params;
  if (tipo !== "ingresso" && tipo !== "uscita") notFound();
  const servizi = await serviziAttivi();
  return (
    <>
      <Testata titolo={tipo === "ingresso" ? "Protocollo in ingresso" : "Protocollo in uscita"} />
      <div className="contenuto">
        <ModuloProtocollo tipo={tipo === "ingresso" ? 0 : 1} servizi={servizi} />
      </div>
    </>
  );
}
