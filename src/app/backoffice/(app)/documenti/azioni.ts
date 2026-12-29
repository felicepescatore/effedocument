"use server";
import { demoAttiva } from "@/lib/demo";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { sql } from "@/lib/db";
import { richiediRuolo, RUOLI_DOCUMENTI } from "@/lib/sessione";
import { collaboratoreInLavorazione, puoVedere, documento, etichetta, responsabileServizio, supervisore, risposte, configurazione, nomeOrganizzazione } from "@/lib/dati";
import { STATI, STATO, WF, RUOLO, puoAvanzare, puoCambiareAssegnatario, puoCambiareServizio, puoRispondere, prossimoStato, sceltePossibili } from "@/lib/dominio";
import { salvaAllegato } from "@/lib/file";
import { registra } from "@/lib/registro";
import { inviaEmail, emailConfigurata } from "@/lib/email";

export type Esito = { errore?: string };

const oggi = () => new Date().toISOString().slice(0, 10);

/** Avanzamento dello stato: stessa logica di modifica_stato.php */
export async function avanzaStato(_p: Esito, form: FormData): Promise<Esito> {
  const op = await richiediRuolo(...RUOLI_DOCUMENTI);
  const id = Number(form.get("id"));
  const d = (await puoVedere(op, id)) ? await documento(id) : null;
  if (!d) return { errore: "Documento non trovato." };
  if (!puoAvanzare(op, d.workflow, d.stato, d.id_assegnatario)) return { errore: "Non puoi far avanzare questo documento nello stato attuale." };

  const scelte = sceltePossibili(d.workflow, d.stato);
  const successivo = Number(form.get("stato"));
  if (!scelte.includes(successivo)) return { errore: "Scegli lo stato successivo." };
  const nota = String(form.get("nota") ?? "").trim();
  const versoPredisposto = prossimoStato(d.workflow, d.stato) === STATO.PREDISPOSTO;
  if (versoPredisposto && !nota) return { errore: "Scrivi la risposta da inviare al richiedente." };

  const prot = await etichetta(d.protocollo);
  const all = await salvaAllegato(form.get("allegato"), `${prot}_${STATI[d.stato]}`);
  if (all && "errore" in all) return { errore: all.errore };
  const nomeFile = all?.nome ?? "";

  await sql.begin(async (tx) => {
    let assegnatario: number | null = op.id;
    if (d.stato === STATO.PREDISPOSTO) {
      // il responsabile annota la risposta preparata
      const [ultima] = await tx<{ id: number }[]>`select id from assegnazioni where id_documento = ${id} order by id desc limit 1`;
      await tx`update risposte set nota_responsabile = ${nota}, data_nota = ${oggi()} where id_assegnazione = ${ultima.id}`;
      if (d.workflow === WF.SEMPLICE || successivo === STATO.LAVORAZIONE) {
        assegnatario = (await collaboratoreInLavorazione(id, tx)) ?? op.id;
      } else {
        assegnatario = (await supervisore(tx)) ?? op.id;
      }
    } else if (successivo === STATO.PREDISPOSTO) {
      assegnatario = await responsabileServizio(d.id_servizio, tx);
    } else if (successivo === STATO.AUTORIZZATO) {
      assegnatario = (await collaboratoreInLavorazione(id, tx)) ?? op.id;
    }

    if (versoPredisposto) {
      const [a] = await tx<{ id: number }[]>`
        insert into assegnazioni (id_documento, id_operatore, stato, nota, allegato, data) values (${id}, ${assegnatario}, ${successivo}, '', ${nomeFile}, ${oggi()}) returning id`;
      await tx`insert into risposte (id_documento, id_assegnazione, testo, allegato, data_risposta) values (${id}, ${a.id}, ${nota}, ${nomeFile}, ${oggi()})`;
    } else {
      await tx`insert into assegnazioni (id_documento, id_operatore, stato, nota, allegato, data) values (${id}, ${assegnatario}, ${successivo}, ${nota}, ${nomeFile}, ${oggi()})`;
    }
  });
  await registra(`${prot}: stato da ${STATI[d.stato]} a ${STATI[successivo]}`, op.id);
  revalidatePath("/backoffice/documenti");
  redirect("/backoffice/documenti?fatto=1");
}

/** Assegnazione a un altro collaboratore del servizio (modifica_assegnatario.php) */
export async function cambiaAssegnatario(_p: Esito, form: FormData): Promise<Esito> {
  const op = await richiediRuolo(RUOLO.RESPONSABILE, RUOLO.PROTOCOLLATORE, RUOLO.SUPERVISORE);
  const id = Number(form.get("id"));
  const nuovo = Number(form.get("operatore"));
  const d = (await puoVedere(op, id)) ? await documento(id) : null;
  if (!d) return { errore: "Documento non trovato." };
  if (!puoCambiareAssegnatario(op, d)) return { errore: "Non puoi riassegnare questo documento." };
  const [ok] = await sql`
    select 1 from servizi_operatori so join operatori o on o.id = so.id_operatore
    where so.id_servizio = ${d.id_servizio} and so.id_operatore = ${nuovo} and o.abilitato and o.ruolo = ${RUOLO.COLLABORATORE}`;
  if (!ok) return { errore: "Scegli un collaboratore del servizio." };
  await sql`insert into assegnazioni (id_documento, id_operatore, stato, data) values (${id}, ${nuovo}, ${d.stato}, ${oggi()})`;
  await registra(`${await etichetta(d.protocollo)}: assegnato a un altro collaboratore`, op.id);
  revalidatePath("/backoffice/documenti");
  redirect("/backoffice/documenti?fatto=1");
}

/** Spostamento a un altro servizio (modifica_document_servizio.php) */
export async function cambiaServizio(_p: Esito, form: FormData): Promise<Esito> {
  const op = await richiediRuolo(RUOLO.RESPONSABILE, RUOLO.PROTOCOLLATORE);
  const id = Number(form.get("id"));
  const servizio = Number(form.get("servizio"));
  const d = (await puoVedere(op, id)) ? await documento(id) : null;
  if (!d) return { errore: "Documento non trovato." };
  if (!puoCambiareServizio(op, d)) return { errore: "Non puoi cambiare il servizio di questo documento." };
  const [s] = await sql<{ id_ufficio: number | null }[]>`select id_ufficio from servizi where id = ${servizio} and abilitato and id_padre is not null`;
  if (!s) return { errore: "Scegli un servizio attivo." };
  await sql.begin(async (tx) => {
    await tx`update documenti set id_servizio = ${servizio}, id_ufficio = ${s.id_ufficio} where id = ${id}`;
    const resp = await responsabileServizio(servizio, tx);
    const stato = resp === null ? STATO.ASSEGNAZIONE : op.ruolo === RUOLO.PROTOCOLLATORE ? STATO.ASSEGNATO : d.stato;
    await tx`insert into assegnazioni (id_documento, id_operatore, stato, data) values (${id}, ${resp}, ${stato}, ${oggi()})`;
  });
  await registra(`${await etichetta(d.protocollo)}: spostato a un altro servizio`, op.id);
  revalidatePath("/backoffice/documenti");
  redirect("/backoffice/documenti?fatto=1");
}

/** Invio della risposta approvata al richiedente (service_invia_risposta.php) */
export async function inviaRisposta(_p: Esito, form: FormData): Promise<Esito> {
  const op = await richiediRuolo(RUOLO.RESPONSABILE, RUOLO.COLLABORATORE, RUOLO.SUPERVISORE);
  const id = Number(form.get("id"));
  const d = (await puoVedere(op, id)) ? await documento(id) : null;
  if (!d) return { errore: "Documento non trovato." };
  if (!puoRispondere(op, d)) return { errore: "La risposta si invia quando il documento è validato." };
  if (!d.email_utente) return { errore: "Il richiedente non ha un indirizzo email." };
  const demo = await demoAttiva();
  if (!demo && !emailConfigurata()) return { errore: "L'invio email non è configurato: imposta le variabili SMTP_HOST, SMTP_USER, SMTP_PASSWORD ed EMAIL_MITTENTE." };
  const [r] = await risposte(id);
  if (!r) return { errore: "Non c'è una risposta da inviare." };
  const prot = await etichetta(d.protocollo);
  const conf = await configurazione();
  const [cc] = await sql<{ email: string }[]>`select email from operatori where id = ${d.id_assegnatario}`;
  if (!demo) try {
    await inviaEmail({
      a: d.email_utente, cc: cc?.email || undefined, mittente: conf.email_mittente || undefined,
      oggetto: `Risposta${nomeOrganizzazione(conf) ? " di " + nomeOrganizzazione(conf) : ""} relativa al documento ${prot}`,
      testo: r.testo, allegato: r.allegato || undefined,
    });
  } catch (e) {
    await registra(`${prot}: invio della risposta non riuscito (${(e as Error).message})`, op.id);
    return { errore: "Invio non riuscito: controlla la configurazione SMTP e riprova." };
  }
  await sql`update risposte set inviata = now() where id = ${r.id}`;
  await registra(`${prot}: risposta ${demo ? "segnata come inviata (demo, nessuna email)" : "inviata"} a ${d.email_utente}`, op.id);
  revalidatePath(`/backoffice/documenti/${id}`);
  redirect(`/backoffice/documenti/${id}?inviata=1`);
}
