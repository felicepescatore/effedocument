"use client";
import { useActionState } from "react";
import { accedi, type StatoAccesso } from "./azioni";
import { Icona } from "@/components/icone";

export function ModuloAccesso() {
  const [stato, azione, inCorso] = useActionState<StatoAccesso, FormData>(accedi, {});
  return (
    <form action={azione}>
      {stato.errore && <p className="messaggio messaggio-errore" role="alert"><Icona nome="avviso" />{stato.errore}</p>}
      <div className="campo">
        <label htmlFor="login">Nome utente</label>
        <input id="login" name="login" type="text" autoComplete="username" defaultValue={stato.login} required autoFocus />
      </div>
      <div className="campo">
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required />
      </div>
      <button type="submit" className="primario" disabled={inCorso}>{inCorso ? "Accesso in corso..." : "Accedi"}</button>
    </form>
  );
}
