import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { operatoreCorrente, paginaIniziale } from "@/lib/sessione";
import { configurazione } from "@/lib/dati";
import { ModuloAccesso } from "./ModuloAccesso";

export const metadata: Metadata = { title: "Accesso operatori" };

export default async function Accesso() {
  const op = await operatoreCorrente();
  if (op) redirect(paginaIniziale(op.ruolo));
  const conf = await configurazione();
  return (
    <div className="accesso">
      <div className="accesso-lato">
        <Link className="brand" href="/"><span className="brand-mark" aria-hidden="true" />eFFe Document</Link>
        <h2>Protocollo e pratiche dell&apos;ente in un unico posto.</h2>
        <p>Area riservata agli operatori{conf.ente ? ` di ${conf.ente}` : ""}: protocolla, assegna e segui ogni documento fino alla risposta.</p>
      </div>
      <div className="accesso-modulo">
        <div className="accesso-box">
          <h1>Accedi</h1>
          <p className="sotto-titolo">{conf.ldap ? "Usa le credenziali di rete dell'ente." : "Usa il nome utente e la password che ti ha dato l'amministratore."}</p>
          <ModuloAccesso />
          <div className="accesso-piede">
            <Link className="indietro" href="/">Torna al sito</Link>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/img/logofp.png" alt="FP" width={46} height={46} />
          </div>
        </div>
      </div>
    </div>
  );
}
