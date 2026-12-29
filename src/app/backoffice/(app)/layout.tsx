import { Sidebar } from "@/components/Sidebar";
import { Piede } from "@/components/Piede";
import { BarraSessione } from "@/components/BarraSessione";
import { ScadenzaSessione } from "@/components/ScadenzaSessione";
import { richiediRuolo } from "@/lib/sessione";
import { esci } from "@/lib/esci";
import { vociMenu } from "@/lib/menu";
import { RUOLI } from "@/lib/dominio";
import { nomeOperatore } from "@/lib/dati";

export default async function LayoutBackoffice({ children }: { children: React.ReactNode }) {
  const op = await richiediRuolo();
  return (
    <div className="app">
      <a className="salta" href="#contenuto">Vai al contenuto</a>
      <Sidebar voci={vociMenu(op.ruolo)} nome={nomeOperatore(op) || op.login} ruolo={RUOLI[op.ruolo]} login={op.login} idRuolo={op.ruolo} esci={esci} />
      <div className="main">
        <BarraSessione dashboard={false} />
        <ScadenzaSessione />
        <main id="contenuto" tabIndex={-1}>{children}</main>
        <Piede />
      </div>
    </div>
  );
}
