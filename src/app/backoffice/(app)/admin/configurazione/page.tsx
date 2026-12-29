import type { Metadata } from "next";
import { richiediRuolo } from "@/lib/sessione";
import { RUOLO } from "@/lib/dominio";
import { configurazione } from "@/lib/dati";
import { emailConfigurata } from "@/lib/email";
import { Testata, Messaggio } from "@/components/Pagina";
import { ModuloAzione } from "@/components/ModuloAzione";
import { salvaConfigurazione } from "../azioni";

export const metadata: Metadata = { title: "Configurazione" };

export default async function Configurazione() {
  await richiediRuolo(RUOLO.AMMINISTRATORE);
  const c = await configurazione();
  return (
    <>
      <Testata titolo="Configurazione" />
      <div className="contenuto">
        <section className="pannello pannello-stretto">
          <ModuloAzione azione={salvaConfigurazione} pulsante="Salva la configurazione">
            <h2>Organizzazione</h2>
            <div className="campi-2">
              <div className="campo"><label htmlFor="ente">Nome dell&apos;organizzazione</label><input id="ente" name="ente" type="text" maxLength={80} defaultValue={c.ente} required /></div>
              <div className="campo"><label htmlFor="sigla">Sigla</label><input id="sigla" name="sigla" type="text" maxLength={4} defaultValue={c.ente_sigla} required pattern="[A-Za-z]{1,4}" /><span className="aiuto">Da 1 a 4 lettere: precede ogni numero di protocollo, ad esempio {c.ente_sigla || "av"}17.</span></div>
            </div>
            <h2>Accesso degli operatori</h2>
            <label className="scelta"><input type="checkbox" name="ldap" defaultChecked={c.ldap} />Verifica le password sul server LDAP dell&apos;organizzazione</label>
            <div className="campi-2" style={{ marginTop: 12 }}>
              <div className="campo"><label htmlFor="ldap_server">Server LDAP</label><input id="ldap_server" name="ldap_server" type="text" defaultValue={c.ldap_server} placeholder="ldaps://ldap.example.it" /></div>
              <div className="campo"><label htmlFor="ldap_dn">DN dell&apos;utente</label><input id="ldap_dn" name="ldap_dn" type="text" defaultValue={c.ldap_dn} placeholder="uid={login},ou=people,dc=example,dc=it" /><span className="aiuto">{"{login}"} viene sostituito dal nome utente. L&apos;amministratore entra sempre con la password locale.</span></div>
            </div>
            <h2>Email</h2>
            {!emailConfigurata() && <Messaggio tipo="info">Il server SMTP non è configurato: le risposte ai richiedenti non possono ancora partire. Va impostato nelle variabili d&apos;ambiente del sito.</Messaggio>}
            <div className="campo"><label htmlFor="email_mittente">Mittente delle risposte</label><input id="email_mittente" name="email_mittente" type="email" defaultValue={c.email_mittente} placeholder="protocollo@example.it" /><span className="aiuto">Usato se non è impostata la variabile EMAIL_MITTENTE.</span></div>
          </ModuloAzione>
        </section>
      </div>
    </>
  );
}
