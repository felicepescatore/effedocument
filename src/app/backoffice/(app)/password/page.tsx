import type { Metadata } from "next";
import { richiediRuolo } from "@/lib/sessione";
import { configurazione } from "@/lib/dati";
import { Testata, Messaggio } from "@/components/Pagina";
import { ModuloAzione } from "@/components/ModuloAzione";
import { cambiaPassword } from "./azioni";
import { operatoreDiProva } from "@/lib/demo";

export const metadata: Metadata = { title: "Cambia password" };

export default async function Password() {
  const op = await richiediRuolo();
  const conf = await configurazione();
  if (await operatoreDiProva(op.login)) return (
    <>
      <Testata titolo="Cambia password" />
      <div className="contenuto"><section className="pannello pannello-stretto"><Messaggio tipo="info">Sito dimostrativo: la password degli operatori di prova non si può cambiare, così resta valida per chiunque voglia provare.</Messaggio></section></div>
    </>
  );
  return (
    <>
      <Testata titolo="Cambia password" />
      <div className="contenuto">
        <section className="pannello pannello-stretto">
          {conf.ldap && op.ruolo !== 0 && <Messaggio tipo="info">L&apos;accesso usa le credenziali di rete della tua organizzazione: la password si cambia lì, non qui.</Messaggio>}
          <ModuloAzione azione={cambiaPassword} pulsante="Cambia password">
            <div className="campo"><label htmlFor="attuale">Password attuale</label><input id="attuale" name="attuale" type="password" autoComplete="current-password" required /></div>
            <div className="campi-2">
              <div className="campo"><label htmlFor="nuova">Nuova password</label><input id="nuova" name="nuova" type="password" autoComplete="new-password" minLength={12} required /><span className="aiuto">Almeno 12 caratteri.</span></div>
              <div className="campo"><label htmlFor="conferma">Ripeti la nuova password</label><input id="conferma" name="conferma" type="password" autoComplete="new-password" minLength={12} required /></div>
            </div>
          </ModuloAzione>
        </section>
      </div>
    </>
  );
}
