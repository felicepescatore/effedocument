import type { Metadata } from "next";
import { richiediRuolo } from "@/lib/sessione";
import { configurazione } from "@/lib/dati";
import { RUOLO } from "@/lib/dominio";
import { Dashboard } from "@/components/Dashboard";
import { SchedeAdmin } from "@/components/SchedeAdmin";

export const metadata: Metadata = { title: "Dashboard" };

export default async function PaginaDashboard() {
  const op = await richiediRuolo();
  const conf = await configurazione().catch(() => null);
  return (
    <>
      <Dashboard op={op} conf={conf} variante="area">{op.ruolo === RUOLO.AMMINISTRATORE && <SchedeAdmin />}</Dashboard>
    </>
  );
}
