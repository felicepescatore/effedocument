"use client";
import { useActionState, useState } from "react";
import Link from "next/link";
import { registraProtocollo, type StatoProtocollo } from "./azioni";
import { Icona, Obbligatorio } from "@/components/icone";
import { MODALITA_RICEZIONE } from "@/lib/dominio";

type Servizio = { id: number; nome: string; tipologia: string; id_ufficio: number | null };
type Ufficio = { id: number; nome: string };

export function ModuloProtocollo({ tipo, servizi, uffici }: { tipo: 0 | 1; servizi: Servizio[]; uffici: Ufficio[] }) {
  const [stato, invia, inCorso] = useActionState<StatoProtocollo, FormData>(registraProtocollo, {});
  const v = stato.valori ?? {};
  const e = stato.campi ?? {};
  const [servizio, setServizio] = useState(v.servizio ?? "");
  const [ufficio, setUfficio] = useState(v.ufficio ?? "");
  const gruppi = Map.groupBy(servizi, (s) => s.tipologia);
  const err = (k: string) => e[k] && <span className="campo-errore" id={`${k}-errore`}>{e[k]}</span>;
  const aria = (k: string) => (e[k] ? { "aria-invalid": true, "aria-describedby": `${k}-errore` } : {});

  return (
    <form action={invia} key={JSON.stringify(stato.valori ?? {})}>
      <input type="hidden" name="tipo" value={tipo} />
      {stato.errore && <p className="messaggio messaggio-errore" role="alert"><Icona nome="avviso" />{stato.errore}</p>}

      <section className="pannello">
        <h2>Pratica</h2>
        <div className="campi-3">
          <div className="campo">
            <label htmlFor="servizio">Servizio<Obbligatorio /></label>
            <select id="servizio" name="servizio" value={servizio} required {...aria("servizio")}
              onChange={(ev) => { setServizio(ev.target.value); const s = servizi.find((x) => String(x.id) === ev.target.value); setUfficio(s?.id_ufficio ? String(s.id_ufficio) : ""); }}>
              <option value="" disabled>Scegli il servizio</option>
              {[...gruppi].map(([t, l]) => <optgroup key={t} label={t}>{l.map((s) => <option key={s.id} value={s.id}>{s.nome}</option>)}</optgroup>)}
            </select>
            {err("servizio")}
          </div>
          <div className="campo">
            <label htmlFor="ufficio">Ufficio</label>
            <select id="ufficio" name="ufficio" value={ufficio} onChange={(ev) => setUfficio(ev.target.value)}>
              <option value="">Quello del servizio</option>
              {uffici.map((u) => <option key={u.id} value={u.id}>{u.nome}</option>)}
            </select>
          </div>
          <div className="campo">
            <label htmlFor="modalita">{tipo === 0 ? "Ricevuto via" : "Inviato via"}<Obbligatorio /></label>
            <select id="modalita" name="modalita" defaultValue={v.modalita ?? ""} required {...aria("modalita")}>
              <option value="" disabled>Scegli</option>
              {MODALITA_RICEZIONE.map((m, i) => <option key={m} value={i}>{m}</option>)}
            </select>
            {err("modalita")}
          </div>
        </div>
        {tipo === 0 && (
          <div className="campi-2">
            <div className="campo">
              <label htmlFor="protocollo_esterno">Numero di protocollo del mittente</label>
              <input id="protocollo_esterno" name="protocollo_esterno" type="text" defaultValue={v.protocollo_esterno} />
              <span className="aiuto">Facoltativo, se il documento ricevuto ne riporta uno.</span>
            </div>
            <div className="campo">
              <label htmlFor="data_invio">Data del documento ricevuto</label>
              <input id="data_invio" name="data_invio" type="date" defaultValue={v.data_invio} {...aria("data_invio")} />
              {err("data_invio")}
            </div>
          </div>
        )}
      </section>

      <section className="pannello">
        <h2>{tipo === 0 ? "Mittente" : "Destinatario"}</h2>
        <div className="campi-2">
          <div className="campo">
            <label htmlFor="cognome">Cognome o ragione sociale<Obbligatorio /></label>
            <input id="cognome" name="cognome" type="text" defaultValue={v.cognome} required {...aria("cognome")} />
            {err("cognome")}
          </div>
          <div className="campo">
            <label htmlFor="nome">Nome</label>
            <input id="nome" name="nome" type="text" defaultValue={v.nome} />
          </div>
          <div className="campo">
            <label htmlFor="email">Email<Obbligatorio /></label>
            <input id="email" name="email" type="email" defaultValue={v.email} required {...aria("email")} />
            {err("email")}
          </div>
          <div className="campo">
            <label htmlFor="telefono">Telefono</label>
            <input id="telefono" name="telefono" type="tel" defaultValue={v.telefono} />
          </div>
        </div>
        <div className="campo">
          <label htmlFor="oggetto">Oggetto<Obbligatorio /></label>
          <textarea id="oggetto" name="oggetto" rows={4} defaultValue={v.oggetto} required minLength={10} maxLength={300} {...aria("oggetto")} />
          {err("oggetto") ?? <span className="aiuto">Da 10 a 300 caratteri.</span>}
        </div>
        <div className="campo">
          <label htmlFor="allegato">Documento</label>
          <input id="allegato" name="allegato" type="file" {...aria("allegato")} />
          {err("allegato") ?? <span className="aiuto">Facoltativo, fino a 3 MB: la scansione o il file del documento.</span>}
        </div>
        <div className="piede-modulo">
          <Link className="bottone secondario" href="/backoffice/documenti">Annulla</Link>
          <button type="submit" className="primario" disabled={inCorso}><Icona nome="timbro" />{inCorso ? "Registrazione..." : "Registra il protocollo"}</button>
        </div>
      </section>
    </form>
  );
}
