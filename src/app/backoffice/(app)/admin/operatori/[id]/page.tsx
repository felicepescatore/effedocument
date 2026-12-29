import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { sql } from "@/lib/db";
import { richiediRuolo } from "@/lib/sessione";
import { RUOLO, RUOLI, maiuscola } from "@/lib/dominio";
import { serviziAttivi } from "@/lib/dati";
import { Testata } from "@/components/Pagina";
import { Icona } from "@/components/icone";
import { ModuloAzione } from "@/components/ModuloAzione";
import { reimpostaPassword, salvaOperatore } from "../../azioni";
import { ReimpostaPassword } from "@/components/ReimpostaPassword";
import { configurazione } from "@/lib/dati";

export const metadata: Metadata = { title: "Operatore" };

type O = { id: number; nome: string; cognome: string; email: string; login: string; ruolo: number; abilitato: boolean; cambio_password: boolean };

const SPIEGAZIONE = [
  "Gestisce servizi, uffici, operatori e configurazione.",
  "Riceve i documenti dei suoi servizi, li assegna e valida le risposte.",
  "Lavora i documenti che gli vengono assegnati e prepara le risposte.",
  "Registra i documenti in ingresso e in uscita.",
  "Consulta i report e li esporta in PDF o Excel.",
  "Autorizza le risposte dei servizi con workflow avanzato.",
];

export default async function Operatore({ params }: { params: Promise<{ id: string }> }) {
  const io = await richiediRuolo(RUOLO.AMMINISTRATORE);
  const { id } = await params;
  const nuovo = id === "nuovo";
  const [o] = nuovo ? [{ id: 0, nome: "", cognome: "", email: "", login: "", ruolo: RUOLO.COLLABORATORE, abilitato: true, cambio_password: false } as O]
    : await sql<O[]>`select id, nome, cognome, email, login, ruolo, abilitato, cambio_password from operatori where id = ${Number(id) || 0}`;
  if (!o) notFound();
  const [servizi, miei, conf] = await Promise.all([serviziAttivi(), sql<{ id_servizio: number }[]>`select id_servizio from servizi_operatori where id_operatore = ${o.id}`, configurazione()]);
  const io_stesso = o.id === io.id;
  const conLdap = conf.ldap && o.ruolo !== RUOLO.AMMINISTRATORE;
  const assegnati = new Set(miei.map((m) => m.id_servizio));
  return (
    <>
      <Testata titolo={nuovo ? "Nuovo operatore" : `Modifica ${o.nome} ${o.cognome}`} />
      <div className="contenuto">
        <section className="pannello pannello-stretto">
          <ModuloAzione azione={salvaOperatore} pulsante="Salva" annulla="/backoffice/admin/operatori">
            {!nuovo && <input type="hidden" name="id" value={o.id} />}
            <div className="campi-2">
              <div className="campo"><label htmlFor="nome">Nome</label><input id="nome" name="nome" type="text" defaultValue={o.nome} required /></div>
              <div className="campo"><label htmlFor="cognome">Cognome</label><input id="cognome" name="cognome" type="text" defaultValue={o.cognome} required /></div>
              <div className="campo"><label htmlFor="email">Email</label><input id="email" name="email" type="email" defaultValue={o.email} /><span className="aiuto">Riceve in copia le risposte inviate ai richiedenti.</span></div>
              <div className="campo"><label htmlFor="login">Nome utente</label><input id="login" name="login" type="text" defaultValue={o.login} required autoComplete="off" /></div>
            </div>
            {io_stesso ? (
              <p className="sotto">La tua password la cambi da «Password», in fondo al menu.</p>
            ) : conLdap ? (
              <p className="sotto">Con l&apos;accesso LDAP la password di questo operatore si gestisce sulla rete della tua organizzazione.</p>
            ) : (
              <div className="campo">
                <label htmlFor="password">Imposta una password temporanea</label>
                <input id="password" name="password" type="password" minLength={12} required={nuovo} autoComplete="new-password" />
                <span className="aiuto">{nuovo
                  ? "Almeno 12 caratteri. Comunicala all'operatore: al primo accesso dovrà sceglierne una sua."
                  : "Lascia vuoto per non cambiarla. Se la imposti, le sessioni aperte dell'operatore si chiudono e al prossimo accesso dovrà sceglierne una sua."}</span>
              </div>
            )}
            <div className="campo">
              <span className="etichetta">Ruolo</span>
              {RUOLI.map((r, i) => (
                <label className="scelta" key={r}><input type="radio" name="ruolo" value={i} defaultChecked={o.ruolo === i} required />
                  <span><strong>{maiuscola(r)}</strong> <span className="sotto" style={{ display: "inline" }}>{SPIEGAZIONE[i]}</span></span></label>
              ))}
            </div>
            <div className="campo">
              <span className="etichetta">Servizi di competenza</span>
              <div className="scelte">
                {servizi.map((s) => <label className="scelta" key={s.id}><input type="checkbox" name="servizi" value={s.id} defaultChecked={assegnati.has(s.id)} />{s.nome} <small>{s.tipologia}</small></label>)}
                {servizi.length === 0 && <span className="sotto">Nessun servizio attivo.</span>}
              </div>
              <span className="aiuto">Contano per responsabili, collaboratori e supervisori. Ogni servizio dovrebbe avere un responsabile.</span>
            </div>
            <label className="scelta"><input type="checkbox" name="abilitato" defaultChecked={o.abilitato} />Attivo: può accedere</label>
          </ModuloAzione>
        </section>
        {!nuovo && !io_stesso && (
          <section className="pannello pannello-stretto">
            <h2>Password dimenticata</h2>
            {o.cambio_password && <p className="messaggio messaggio-info"><Icona nome="info" />{o.login} ha una password temporanea e non l&apos;ha ancora cambiata.</p>}
            {conLdap ? <p className="sotto">Con l&apos;accesso LDAP la password di questo operatore si gestisce sulla rete della tua organizzazione.</p>
              : <ReimpostaPassword azione={reimpostaPassword} id={o.id} login={o.login} />}
          </section>
        )}
      </div>
    </>
  );
}
