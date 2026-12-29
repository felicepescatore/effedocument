import "server-only";
import { cache } from "react";
import { sql } from "./db";
import { RUOLO, STATO, protocolloCompleto } from "./dominio";
import type { Operatore } from "./sessione";

export type Configurazione = { ente: string; ente_sigla: string; ldap: boolean; ldap_server: string; ldap_dn: string; email_mittente: string };

export const configurazione = cache(async (): Promise<Configurazione> => {
  const [c] = await sql<Configurazione[]>`select ente, ente_sigla, ldap, ldap_server, ldap_dn, email_mittente from configurazione where id = 1`;
  return c ?? { ente: "", ente_sigla: "", ldap: false, ldap_server: "", ldap_dn: "", email_mittente: "" };
});

/** Nome dell'organizzazione da mostrare: vuoto finche' resta quello provvisorio. */
export const nomeOrganizzazione = (c: Configurazione | null | undefined) => (c?.ente && c.ente !== "La mia organizzazione" ? c.ente : "");

export async function sigla() { return (await configurazione()).ente_sigla; }

export type RigaDocumento = {
  id: number; protocollo: number; protocollo_tipo: number; data: string; allegato: string; oggetto: string;
  id_servizio: number; servizio: string; tipologia: string | null; workflow: number;
  stato: number; data_stato: string; id_assegnatario: number | null; assegnatario: string | null;
  priorita: number; utente: string | null; email_utente: string | null;
};

/** Ultima riga di assegnazione = stato attuale del documento */
const ULTIMA = sql`(select distinct on (id_documento) * from assegnazioni order by id_documento, id desc)`;

const PRIORITA_SQL = sql`(case when current_date - d.data < 5 then 0 when current_date - d.data < 10 then 1 when current_date - d.data < 15 then 2 else 3 end)`;

const SELECT_DOC = sql`
  select d.id, d.protocollo, d.protocollo_tipo, d.data, d.allegato, d.oggetto, d.id_servizio,
         s.nome as servizio, t.nome as tipologia, coalesce(t.workflow, s.workflow) as workflow,
         a.stato, a.data as data_stato, a.id_operatore as id_assegnatario,
         nullif(trim(coalesce(o.nome,'') || ' ' || coalesce(o.cognome,'')), '') as assegnatario,
         ${PRIORITA_SQL}::int as priorita,
         nullif(trim(coalesce(u.nome,'') || ' ' || coalesce(u.cognome,'')), '') as utente, u.email as email_utente
  from documenti d
  join ${ULTIMA} a on a.id_documento = d.id
  join servizi s on s.id = d.id_servizio
  left join servizi t on t.id = s.id_padre
  left join operatori o on o.id = a.id_operatore
  left join utenti u on u.id = d.id_utente`;

/** Quali documenti vede un operatore (come nella versione PHP) */
function visibili(op: Operatore) {
  if (op.ruolo === RUOLO.PROTOCOLLATORE) return sql`true`;
  if (op.ruolo === RUOLO.RESPONSABILE) return sql`d.id_servizio in (select id_servizio from servizi_operatori where id_operatore = ${op.id})`;
  return sql`exists (select 1 from assegnazioni x where x.id_documento = d.id and x.id_operatore = ${op.id})`;
}

export type Filtri = { tipo?: number; priorita?: number; operatore?: number; tipologia?: number; servizio?: number };
export const PER_PAGINA = 30;

export async function elencoDocumenti(op: Operatore, f: Filtri, pagina: number) {
  const cond = sql`
    ${visibili(op)}
    ${f.tipo !== undefined ? sql`and d.protocollo_tipo = ${f.tipo}` : sql``}
    ${f.priorita !== undefined ? sql`and ${PRIORITA_SQL} = ${f.priorita}` : sql``}
    ${f.operatore !== undefined ? sql`and a.id_operatore = ${f.operatore}` : sql``}
    ${f.tipologia !== undefined ? sql`and s.id_padre = ${f.tipologia}` : sql``}
    ${f.servizio !== undefined ? sql`and d.id_servizio = ${f.servizio}` : sql``}`;
  const righe = await sql<RigaDocumento[]>`${SELECT_DOC} where ${cond} order by d.id desc limit ${PER_PAGINA} offset ${(pagina - 1) * PER_PAGINA}`;
  const [{ totale }] = await sql<{ totale: number }[]>`
    select count(*)::int as totale from documenti d join ${ULTIMA} a on a.id_documento = d.id join servizi s on s.id = d.id_servizio where ${cond}`;
  return { righe, totale };
}

/** Ricerca per protocollo, data o richiedente (ristretta ai servizi dell'operatore, salvo protocollatore e supervisore). */
export async function cercaDocumenti(op: Operatore, q: { protocollo?: number; data?: string; utente?: number }) {
  const ambito = op.ruolo === RUOLO.PROTOCOLLATORE || op.ruolo === RUOLO.SUPERVISORE
    ? sql`true`
    : sql`d.id_servizio in (select id_servizio from servizi_operatori where id_operatore = ${op.id})`;
  // il collaboratore trova solo i documenti che ha in carico
  const proprio = op.ruolo === RUOLO.COLLABORATORE ? sql`and a.id_operatore = ${op.id}` : sql``;
  const criterio =
    q.protocollo !== undefined ? sql`d.protocollo = ${q.protocollo}` :
    q.data ? sql`d.data = ${q.data}` :
    q.utente !== undefined ? sql`d.id_utente = ${q.utente}` : sql`false`;
  return sql<RigaDocumento[]>`${SELECT_DOC} where ${criterio} and ${ambito} ${proprio} order by d.id desc limit 200`;
}

export async function documento(id: number) {
  const [d] = await sql<(RigaDocumento & {
    modalita_ricezione: number; protocollo_esterno: string; data_invio: string | null; id_ufficio: number | null; ufficio: string | null;
    id_utente: number | null; telefono_utente: string | null;
  })[]>`
    select x.*, d.modalita_ricezione, d.protocollo_esterno, d.data_invio, d.id_ufficio, uf.nome as ufficio, d.id_utente, u.telefono as telefono_utente
    from (${SELECT_DOC} where d.id = ${id}) x
    join documenti d on d.id = x.id left join uffici uf on uf.id = d.id_ufficio left join utenti u on u.id = d.id_utente`;
  return d ?? null;
}

export async function puoVedere(op: Operatore, idDocumento: number) {
  const [r] = await sql`select 1 from documenti d where d.id = ${idDocumento} and ${visibili(op)}`;
  return Boolean(r);
}

export type Passaggio = { id: number; stato: number; data: string; nota: string; allegato: string; operatore: string | null; creato: Date };
export async function storico(idDocumento: number) {
  return sql<Passaggio[]>`
    select a.id, a.stato, a.data, a.nota, a.allegato, a.creato,
           nullif(trim(coalesce(o.nome,'') || ' ' || coalesce(o.cognome,'')), '') as operatore
    from assegnazioni a left join operatori o on o.id = a.id_operatore
    where a.id_documento = ${idDocumento} order by a.id desc`;
}

export type Risposta = { id: number; id_assegnazione: number; testo: string; allegato: string; data_risposta: string; nota_responsabile: string; data_nota: string | null; inviata: Date | null };
export async function risposte(idDocumento: number) {
  return sql<Risposta[]>`select id, id_assegnazione, testo, allegato, data_risposta, nota_responsabile, data_nota, inviata from risposte where id_documento = ${idDocumento} order by id desc`;
}

/** Responsabile (abilitato) di un servizio, o null. */
export async function responsabileServizio(idServizio: number, tx = sql) {
  const [r] = await tx<{ id: number }[]>`
    select o.id from servizi_operatori so join operatori o on o.id = so.id_operatore
    where so.id_servizio = ${idServizio} and o.abilitato and o.ruolo = ${RUOLO.RESPONSABILE} order by o.id limit 1`;
  return r?.id ?? null;
}

export async function supervisore(tx = sql) {
  const [r] = await tx<{ id: number }[]>`select id from operatori where ruolo = ${RUOLO.SUPERVISORE} and abilitato order by id limit 1`;
  return r?.id ?? null;
}

/** Chi ha avuto il documento in lavorazione (l'ultima volta). */
export async function collaboratoreInLavorazione(idDocumento: number, tx = sql) {
  const [r] = await tx<{ id_operatore: number | null }[]>`
    select id_operatore from assegnazioni where id_documento = ${idDocumento} and stato = ${STATO.LAVORAZIONE} order by id desc limit 1`;
  return r?.id_operatore ?? null;
}

export async function collaboratoriServizio(idServizio: number) {
  return sql<{ id: number; nome: string; cognome: string }[]>`
    select o.id, o.nome, o.cognome from servizi_operatori so join operatori o on o.id = so.id_operatore
    where so.id_servizio = ${idServizio} and o.abilitato and o.ruolo = ${RUOLO.COLLABORATORE} order by o.nome, o.cognome`;
}

export async function tipologie(soloAttive = true) {
  return sql<{ id: number; nome: string; workflow: number; abilitato: boolean; id_ufficio: number | null }[]>`
    select id, nome, workflow, abilitato, id_ufficio from servizi where id_padre is null ${soloAttive ? sql`and abilitato` : sql``} order by nome`;
}

export async function serviziAttivi(idTipologia?: number) {
  return sql<{ id: number; nome: string; id_padre: number; id_ufficio: number | null; tipologia: string }[]>`
    select s.id, s.nome, s.id_padre, s.id_ufficio, t.nome as tipologia from servizi s join servizi t on t.id = s.id_padre
    where s.abilitato and t.abilitato ${idTipologia !== undefined ? sql`and s.id_padre = ${idTipologia}` : sql``}
    order by t.nome, s.nome`;
}

export async function operatoriFiltro(op: Operatore) {
  if (op.ruolo === RUOLO.PROTOCOLLATORE)
    return sql<{ id: number; nome: string; cognome: string }[]>`select id, nome, cognome from operatori where abilitato and ruolo in (1,2,5) order by nome, cognome`;
  return sql<{ id: number; nome: string; cognome: string }[]>`
    select distinct o.id, o.nome, o.cognome from servizi_operatori so join operatori o on o.id = so.id_operatore
    where so.id_servizio in (select id_servizio from servizi_operatori where id_operatore = ${op.id}) and o.abilitato order by o.nome, o.cognome`;
}

/** Nuovo numero di protocollo: il massimo per quel tipo (ingresso/uscita) piu' uno. */
export async function nuovoProtocollo(tipo: number, tx = sql) {
  // blocco per tipo: due invii contemporanei non prendono lo stesso numero
  await tx`select pg_advisory_xact_lock(4242, ${tipo})`;
  const [r] = await tx<{ n: number }[]>`select coalesce(max(protocollo), 0) + 1 as n from documenti where protocollo_tipo = ${tipo}`;
  return r.n;
}

export async function etichetta(numero: number) { return protocolloCompleto(await sigla(), numero); }

export const nomeOperatore = (o: { nome?: string | null; cognome?: string | null } | null | undefined) =>
  o ? `${o.nome ?? ""} ${o.cognome ?? ""}`.trim() : "";

/** Pratiche aperte visibili all'operatore (per la pagina iniziale), le piu' urgenti prima. */
export async function praticheAperte(op: Operatore, limite = 300) {
  return sql<RigaDocumento[]>`${SELECT_DOC} where ${visibili(op)} and a.stato <> ${STATO.EVASO}
    order by ${PRIORITA_SQL} desc, d.data asc, d.id asc limit ${limite}`;
}

/** Numeri per la pagina iniziale: quanto e' stato chiuso negli ultimi 30 giorni e protocollato oggi tra cio' che l'operatore vede. */
export async function numeriOperatore(op: Operatore) {
  const [r] = await sql<{ evase: number; oggi: number; mie_evase: number }[]>`
    select count(*) filter (where a.stato = ${STATO.EVASO} and a.data >= current_date - 30)::int as evase,
           count(*) filter (where d.data = current_date)::int as oggi,
           count(*) filter (where a.stato = ${STATO.EVASO} and a.data >= current_date - 30
             and exists (select 1 from assegnazioni x where x.id_documento = d.id and x.id_operatore = ${op.id}))::int as mie_evase
    from documenti d join ${ULTIMA} a on a.id_documento = d.id where ${visibili(op)}`;
  return r;
}
