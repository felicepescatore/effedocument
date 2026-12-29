import { SiteBar } from "@/components/SiteBar";
import { Piede } from "@/components/Piede";
import { databaseConfigurato } from "@/lib/db";
import { operatoreCorrente } from "@/lib/sessione";

export default async function LayoutSportello({ children }: { children: React.ReactNode }) {
  const op = databaseConfigurato ? await operatoreCorrente().catch(() => null) : null;
  return (
    <>
      <SiteBar utente={op ? { login: op.login, ruolo: op.ruolo } : null} />
      <main className="fo-main">{children}</main>
      <Piede />
    </>
  );
}
