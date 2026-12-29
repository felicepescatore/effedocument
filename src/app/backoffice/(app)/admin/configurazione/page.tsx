import type { Metadata } from "next";
import { richiediRuolo } from "@/lib/sessione";
import { RUOLO } from "@/lib/dominio";
import { configurazione } from "@/lib/dati";
import { casellaInvio } from "@/lib/email";
import { sql } from "@/lib/db";
import { PresetCasella } from "@/components/PresetCasella";
import { Testata, Messaggio } from "@/components/Pagina";
import { ModuloAzione } from "@/components/ModuloAzione";
import { provaCasella, salvaCasella, salvaConfigurazione } from "../azioni";

export const metadata: Metadata = { title: "Configurazione" };

export default async function Configurazione() {
  const op = await richiediRuolo(RUOLO.AMMINISTRATORE);
  const [c, casella, [riga]] = await Promise.all([configurazione(), casellaInvio(), sql<{ smtp_host: string; smtp_porta: number; smtp_tls: boolean; smtp_utente: string; ha_password: boolean }[]>`
    select smtp_host, smtp_porta, smtp_tls, smtp_utente, smtp_password <> '' as ha_password from configurazione where id = 1`]);
  const s = riga ?? { smtp_host: "", smtp_porta: 587, smtp_tls: false, smtp_utente: "", ha_password: false };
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
          </ModuloAzione>
        </section>

        <section className="pannello pannello-stretto" id="casella">
          <h2>Casella di invio</h2>
          <p className="sotto">È la casella da cui partono le risposte ai richiedenti. Va bene una casella che hai già; su Microsoft 365 e Google Workspace serve una password per le app.</p>
          {casella.origine === "nessuna" && <Messaggio tipo="info">Nessuna casella impostata: le risposte ai richiedenti non possono ancora partire.</Messaggio>}
          {casella.origine === "variabili" && <Messaggio tipo="info">Ora le email partono dalla casella delle variabili d&apos;ambiente del sito ({casella.host}). Se la imposti qui, vale questa.</Messaggio>}
          <ModuloAzione azione={salvaCasella} pulsante="Salva la casella di invio">
            <PresetCasella />
            <div className="campi-porta">
              <div className="campo"><label htmlFor="smtp_host">Server</label><input id="smtp_host" name="smtp_host" type="text" defaultValue={s.smtp_host} placeholder="smtp.dominio.it" autoComplete="off" spellCheck={false} /></div>
              <div className="campo"><label htmlFor="smtp_porta">Porta</label><input id="smtp_porta" name="smtp_porta" type="number" min={1} max={65535} defaultValue={s.smtp_porta} /></div>
            </div>
            <label className="scelta"><input type="checkbox" name="smtp_tls" defaultChecked={s.smtp_tls} />Connessione TLS diretta (di solito porta 465; con la 587 lascialo spento)</label>
            <div className="campi-2" style={{ marginTop: 12 }}>
              <div className="campo"><label htmlFor="smtp_utente">Utente (di solito l&apos;indirizzo completo della casella)</label><input id="smtp_utente" name="smtp_utente" type="text" defaultValue={s.smtp_utente} autoComplete="off" spellCheck={false} /></div>
              <div className="campo"><label htmlFor="smtp_password">Password della casella</label><input id="smtp_password" name="smtp_password" type="password" autoComplete="new-password" placeholder={s.ha_password ? "salvata: lascia vuoto per non cambiarla" : ""} />
                {s.ha_password && <span className="aiuto">La password salvata non si mostra mai.</span>}</div>
            </div>
            <div className="campo"><label htmlFor="email_mittente">Mittente (l&apos;indirizzo deve essere quello della casella)</label><input id="email_mittente" name="email_mittente" type="text" defaultValue={c.email_mittente} placeholder={`${c.ente || "Protocollo"} <protocollo@dominio.it>`} spellCheck={false} />
              <span className="aiuto">Un indirizzo, oppure Nome &lt;indirizzo&gt;. Per togliere la casella, svuota il campo Server e salva.</span></div>
          </ModuloAzione>
          {casella.origine !== "nessuna" && (
            <ModuloAzione azione={provaCasella} pulsante="Invia un'email di prova" pulsanteClasse="secondario" className="prova-casella">
              <div className="campo"><label htmlFor="prova_a">Invia una prova a</label><input id="prova_a" name="prova_a" type="email" defaultValue={op.email} required /></div>
            </ModuloAzione>
          )}
        </section>
      </div>
    </>
  );
}
