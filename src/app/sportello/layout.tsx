import { SiteBar } from "@/components/SiteBar";
import { Piede } from "@/components/Piede";
import { databaseConfigurato } from "@/lib/db";
import { operatoreCorrente } from "@/lib/sessione";

export default async function LayoutSportello({ children }: { children: React.ReactNode }) {
  const op = databaseConfigurato ? await operatoreCorrente().catch(() => null) : null;
  return (
    <>
      <a className="salta" href="#contenuto">Vai al contenuto</a>
      <SiteBar utente={op ? { login: op.login, ruolo: op.ruolo } : null} />
      <main className="fo-main" id="contenuto" tabIndex={-1}>{children}</main>
      <Piede />
    </>
  );
}
