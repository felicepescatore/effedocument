import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { DASHBOARD, operatoreCorrente, operatoreDaCompletare } from "@/lib/sessione";
import { databaseConfigurato } from "@/lib/db";
import { ModuloAzione } from "@/components/ModuloAzione";
import { UtenteBadge } from "@/components/UtenteBadge";
import { BarraSessione } from "@/components/BarraSessione";
import { scegliPassword } from "./azioni";

export const metadata: Metadata = { title: "Scegli la tua password" };
export const dynamic = "force-dynamic";

export default async function NuovaPassword() {
  if (!databaseConfigurato) redirect("/backoffice/accesso");
  const op = await operatoreDaCompletare();
  if (!op) redirect((await operatoreCorrente()) ? DASHBOARD : "/backoffice/accesso");
  return (
    <div className="accesso">
      <div className="accesso-lato" role="complementary" aria-label="Presentazione">
        <Link className="brand" href={DASHBOARD} title="La mia dashboard"><span className="brand-mark" aria-hidden="true" />eFFe Document</Link>
        <h2>Prima di iniziare, scegli una password tua.</h2>
        <p>L&apos;amministratore ti ha dato una password temporanea: vale solo per questo accesso.</p>
      </div>
      <main className="accesso-modulo" id="contenuto">
        <div className="accesso-box">
          <UtenteBadge login={op.login} ruolo={op.ruolo} chiaro />
          <h1>Scegli la tua password</h1>
          <p className="sotto-titolo">Almeno 12 caratteri. Una frase di più parole è facile da ricordare e difficile da indovinare.</p>
          <ModuloAzione azione={scegliPassword} pulsante="Salva ed entra">
            <div className="campo"><label htmlFor="nuova">Nuova password</label><input id="nuova" name="nuova" type="password" autoComplete="new-password" minLength={12} required autoFocus /></div>
            <div className="campo"><label htmlFor="conferma">Ripeti la nuova password</label><input id="conferma" name="conferma" type="password" autoComplete="new-password" minLength={12} required /></div>
          </ModuloAzione>
          <div className="accesso-piede"><BarraSessione dashboard={false} /></div>
        </div>
      </main>
    </div>
  );
}
