"use client";
import { useActionState } from "react";
import { Icona } from "./icone";

type Esito = { errore?: string; ok?: string };

/** Modulo collegato a una Server Action: mostra l'errore restituito e blocca il doppio invio. */
export function ModuloAzione({ azione, children, pulsante, annulla, file, className, pulsanteClasse = "primario" }: {
  azione: (p: Esito, f: FormData) => Promise<Esito>; children: React.ReactNode; pulsante: string;
  annulla?: string; file?: boolean; className?: string; pulsanteClasse?: string;
}) {
  const [stato, invia, inCorso] = useActionState<Esito, FormData>(azione, {});
  return (
    <form action={invia} className={className} encType={file ? "multipart/form-data" : undefined}>
      {stato.errore && <p className="messaggio messaggio-errore" role="alert"><Icona nome="avviso" />{stato.errore}</p>}
      {stato.ok && <p className="messaggio messaggio-ok" role="status"><Icona nome="ok" />{stato.ok}</p>}
      {children}
      <div className="piede-modulo">
        {annulla ? <a className="bottone secondario" href={annulla}>Annulla</a> : <span />}
        <button type="submit" className={pulsanteClasse} disabled={inCorso}>{inCorso ? "Attendere..." : pulsante}</button>
      </div>
    </form>
  );
}
