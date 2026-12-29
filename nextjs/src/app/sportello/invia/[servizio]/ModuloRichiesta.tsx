"use client";
import { useActionState } from "react";
import Link from "next/link";
import { inviaRichiesta, type StatoInvio } from "../azioni";
import { Icona, Obbligatorio } from "@/components/icone";

export function ModuloRichiesta({ servizio }: { servizio: number }) {
  const [stato, invia, inCorso] = useActionState<StatoInvio, FormData>(inviaRichiesta, {});
  const v = stato.valori ?? {};
  const e = stato.campi ?? {};
  const err = (k: string) => e[k] && <span className="campo-errore" id={`${k}-errore`}>{e[k]}</span>;
  const aria = (k: string) => (e[k] ? { "aria-invalid": true, "aria-describedby": `${k}-errore` } : {});
  return (
    <form action={invia} key={JSON.stringify(v)}>
      <input type="hidden" name="servizio" value={servizio} />
      <div className="nascosto" aria-hidden="true"><label htmlFor="sito_web">Non compilare</label><input id="sito_web" name="sito_web" type="text" tabIndex={-1} autoComplete="off" /></div>
      {stato.errore && <p className="messaggio messaggio-errore" role="alert"><Icona nome="avviso" />{stato.errore}</p>}
      <div className="campi-2">
        <div className="campo"><label htmlFor="nome">Nome<Obbligatorio /></label><input id="nome" name="nome" type="text" autoComplete="given-name" defaultValue={v.nome} required {...aria("nome")} />{err("nome")}</div>
        <div className="campo"><label htmlFor="cognome">Cognome<Obbligatorio /></label><input id="cognome" name="cognome" type="text" autoComplete="family-name" defaultValue={v.cognome} required {...aria("cognome")} />{err("cognome")}</div>
        <div className="campo"><label htmlFor="email">Email<Obbligatorio /></label><input id="email" name="email" type="email" autoComplete="email" defaultValue={v.email} required {...aria("email")} />{err("email") ?? <span className="aiuto">La useremo per inviarti la risposta.</span>}</div>
        <div className="campo"><label htmlFor="telefono">Telefono</label><input id="telefono" name="telefono" type="tel" autoComplete="tel" defaultValue={v.telefono} /></div>
      </div>
      <div className="campo"><label htmlFor="oggetto">Oggetto della richiesta<Obbligatorio /></label><textarea id="oggetto" name="oggetto" rows={5} defaultValue={v.oggetto} required minLength={10} maxLength={300} {...aria("oggetto")} />{err("oggetto") ?? <span className="aiuto">Da 10 a 300 caratteri.</span>}</div>
      <div className="campo"><label htmlFor="allegato">Allegato</label><input id="allegato" name="allegato" type="file" {...aria("allegato")} />{err("allegato") ?? <span className="aiuto">Facoltativo, fino a 3 MB.</span>}</div>
      <div className="piede-modulo">
        <Link className="bottone secondario" href="/sportello/invia"><Icona nome="freccia-sinistra" />Cambia servizio</Link>
        <button type="submit" className="primario" disabled={inCorso}>{inCorso ? "Invio in corso..." : "Invia la richiesta"}</button>
      </div>
    </form>
  );
}
