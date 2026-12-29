"use client";
import { useState } from "react";
import { Icona } from "@/components/icone";

async function chiama(corpo: object): Promise<{ ok?: boolean; errore?: string }> {
  try {
    const r = await fetch("/api/proprietario", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo), cache: "no-store" });
    return await r.json();
  } catch {
    return { errore: "Il sito non risponde: riprova tra poco." };
  }
}

/** Creazione del primo amministratore (o recupero dell'accesso) con il codice scritto nel database. */
export function PrimoUtente({ recupero }: { recupero: boolean }) {
  const [preparato, setPreparato] = useState(false);
  const [errore, setErrore] = useState("");
  const [attesa, setAttesa] = useState(false);

  async function prepara() {
    setAttesa(true); setErrore("");
    const r = await chiama({});
    setAttesa(false);
    if (r.ok) setPreparato(true); else setErrore(r.errore ?? "Non è stato possibile preparare il codice.");
  }

  async function crea(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setAttesa(true); setErrore("");
    const r = await chiama(Object.fromEntries(["codice", "nome", "cognome", "login", "password"].map((k) => [k, String(f.get(k) ?? "")])));
    if (r.ok) { window.location.reload(); return; }
    setAttesa(false);
    setErrore(r.errore ?? "Non è stato possibile completare l'operazione.");
  }

  return (
    <div className="primo-utente">
      {errore && <p className="messaggio messaggio-errore" role="alert"><Icona nome="avviso" />{errore}</p>}
      <ol className="passi-codice">
        <li className={preparato ? "fatto" : "attivo"}>
          <strong>Prepara il codice.</strong> Il sito lo scrive nel database e non lo mostra.
          {!preparato
            ? <div><button type="button" className="primario" onClick={prepara} disabled={attesa}><Icona nome="chiave" />{attesa ? "Attendere..." : "Prepara il codice"}</button></div>
            : <p className="messaggio messaggio-ok" role="status"><Icona nome="ok" />Codice pronto, vale un&apos;ora. Se lo chiedi di nuovo resta lo stesso.</p>}
        </li>
        <li className={preparato ? "attivo" : ""}>
          <strong>Copialo dal database.</strong> Su Vercel: Storage, il database, tabella <code>codice_proprietario</code>, colonna <code>codice</code>. Oppure esegui <code>select codice from public.codice_proprietario;</code>
        </li>
        <li className={preparato ? "attivo" : ""}>
          <strong>Scrivi il codice e i tuoi dati.</strong>
          <form onSubmit={crea} className="modulo-codice">
            <div className="campo"><label htmlFor="codice">Codice</label><input id="codice" name="codice" type="text" autoComplete="off" spellCheck={false} placeholder="XXXXX-XXXXX-XXXXX-XXXXX" required /></div>
            <div className="campi-2">
              <div className="campo"><label htmlFor="nome">Nome</label><input id="nome" name="nome" type="text" autoComplete="given-name" required maxLength={60} /></div>
              <div className="campo"><label htmlFor="cognome">Cognome</label><input id="cognome" name="cognome" type="text" autoComplete="family-name" required maxLength={60} /></div>
            </div>
            <div className="campo"><label htmlFor="login">Nome utente</label><input id="login" name="login" type="text" autoComplete="username" required minLength={3} maxLength={40} />{recupero && <span className="aiuto">Quello che già usi, per cambiarne la password.</span>}</div>
            <div className="campo"><label htmlFor="password">{recupero ? "Nuova password" : "Password"}</label><input id="password" name="password" type="password" autoComplete="new-password" required minLength={12} /><span className="aiuto">Almeno 12 caratteri.</span></div>
            <button type="submit" className="primario" disabled={attesa}>{attesa ? "Attendere..." : "Crea ed entra"}</button>
          </form>
        </li>
      </ol>
    </div>
  );
}
