// Dati di esempio di eFFe Document (gli stessi della demo interattiva).
// Si caricano a comando dall'amministrazione (Panoramica, "Carica i dati di esempio")
// oppure all'installazione con EFFE_DATI_ESEMPIO=1. Si aggiungono a quelli esistenti.

export const LOGIN_ESEMPIO = ["protocollo", "responsabile", "collaboratore", "supervisore", "report"];

const UFFICI = [
  ["Protocollo generale", "Piano terra"],
  ["Ufficio tecnico", "Primo piano"],
  ["Tributi", "Secondo piano"],
];
// [nome, ufficio, workflow] e, per ciascuna, i servizi [nome, responsabile?]
const TIPOLOGIE = [
  ["Edilizia", "Ufficio tecnico", 0, ["Accesso agli atti", "SCIA e permessi"]],
  ["Tributi", "Tributi", 1, ["Rimborso TARI", "Accertamenti IMU"]],
  ["Servizi demografici", "Protocollo generale", 0, ["Certificati"]],
];
// [login, ruolo, nome, cognome, servizi]
const OPERATORI = [
  ["protocollo", 3, "Paola", "Russo", []],
  ["responsabile", 1, "Giorgio", "Leone", ["Accesso agli atti", "SCIA e permessi", "Rimborso TARI", "Accertamenti IMU"]],
  ["collaboratore", 2, "Mario", "Rossi", ["Accesso agli atti", "SCIA e permessi", "Rimborso TARI", "Accertamenti IMU"]],
  ["supervisore", 5, "Anna", "Bianchi", ["Rimborso TARI", "Accertamenti IMU"]],
  ["report", 4, "Elisa", "Marino", []],
];
// [nome, cognome, email, servizio, oggetto, giorni fa, modalita, allegato, passi [stato, login, testo]]
const DOCUMENTI = [
  ["Giulia", "Esposito", "giulia.esposito@example.com", "Accesso agli atti", "Richiesta di accesso agli atti della pratica edilizia di via Roma 12", 1, 0, "", [[1, "responsabile"]]],
  ["Marta", "Galli", "marta.galli@example.com", "Certificati", "Richiesta di certificato storico di residenza", 2, 0, "", [[0, null]]],
  ["Luca", "Ferri", "luca.ferri@example.com", "SCIA e permessi", "Comunicazione di inizio lavori per manutenzione straordinaria", 7, 1, "", [[1, "responsabile"], [1, "collaboratore"], [2, "collaboratore"]]],
  ["Sara", "Conti", "sara.conti@example.com", "Rimborso TARI", "Chiedo il rimborso della TARI 2025 versata due volte", 4, 2, "", [[1, "responsabile"], [1, "collaboratore"], [2, "collaboratore"], [3, "responsabile", "Gentile Sara, il rimborso è stato disposto: lo riceverà sul conto indicato entro 60 giorni."]]],
  ["Paolo", "Greco", "paolo.greco@example.com", "Accertamenti IMU", "Ricorso contro l'avviso di accertamento IMU 2024", 12, 4, "", [[1, "responsabile"], [1, "collaboratore"], [2, "collaboratore"], [3, "responsabile", "Gentile Paolo, l'avviso è stato annullato in autotutela."], [4, "supervisore", "Risposta corretta."]]],
  ["Chiara", "Villa", "chiara.villa@example.com", "Accesso agli atti", "Copia della concessione edilizia n. 45/2019", 18, 3, "", [[1, "responsabile"], [1, "collaboratore"], [2, "collaboratore"], [3, "responsabile", "Gentile Chiara, trova in allegato la copia richiesta."], [4, "collaboratore", "Va bene."], [6, "collaboratore"]]],
  ["Davide", "Romano", "davide.romano@example.com", "SCIA e permessi", "Richiesta di proroga dei termini per la fine lavori", 16, 1, "", [[1, "responsabile"]]],
  ["Studio tecnico Moretti", "", "info@studiomoretti.example.com", "SCIA e permessi", "Integrazione documentale alla SCIA del 3 novembre", 11, 3, "", [[1, "responsabile"], [1, "collaboratore"]]],
];
const USCITA = ["Agenzia delle Entrate", "", "ufficio@entrate.example.com", "Accertamenti IMU", "Trasmissione dei dati sui versamenti IMU 2025", 3, 1];
// [tipo, titolo, breve, testo, servizio, giorni fa]
const EXTRA = [
  [0, "Sportello chiuso il 2 gennaio", "Chiusura straordinaria", "Il 2 gennaio lo sportello resterà chiuso. Le richieste online vengono comunque protocollate.", null, 6],
  [0, "Nuovi orari dell'ufficio tecnico", "Dal 7 gennaio", "Dal 7 gennaio l'ufficio tecnico riceve il martedì e il giovedì dalle 9 alle 12.", "SCIA e permessi", 14],
  [1, "Quanto tempo serve per una risposta?", "Tempi di risposta", "Di norma entro 30 giorni dalla data di protocollo. Il numero di protocollo che ricevi all'invio serve per chiedere notizie sulla richiesta.", null, 20],
  [1, "Posso allegare più di un file?", "Allegati", "Puoi allegare un solo file fino a 3 MB: se hai più documenti, raccoglili in un PDF o in un archivio zip.", null, 25],
  [1, "Come chiedo il rimborso della TARI pagata due volte?", "Rimborsi", "Invia una richiesta al servizio Rimborso TARI allegando le due ricevute di pagamento.", "Rimborso TARI", 30],
];

/** I dati di esempio ci sono gia'? */
export async function datiEsempioPresenti(sql) {
  const [r] = await sql`select (select count(*) from dati_esempio) + (select count(*) from operatori where login in ${sql(LOGIN_ESEMPIO)} and ruolo <> 0) as n`;
  return Number(r.n) > 0;
}

/**
 * Carica i dati di esempio in un'unica transazione.
 * `hash` calcola l'impronta di una password (scrypt). Gli operatori di esempio hanno password uguale al nome utente.
 */
export async function caricaDatiEsempio(sql, hash) {
  if (await datiEsempioPresenti(sql)) return { caricati: false, motivo: "I dati di esempio sono già stati caricati." };
  const password = {};
  for (const [login] of OPERATORI) password[login] = await hash(login);
  let documenti = 0;
  await sql.begin(async (tx) => {
    const giorno = (n) => tx`(current_date - ${n}::int)`;
    const segna = (tabella, id) => tx`insert into dati_esempio (tabella, id) values (${tabella}, ${id}) on conflict do nothing`;
    const uffici = {};
    for (const [nome, descrizione] of UFFICI) {
      const [u] = await tx`insert into uffici (nome, descrizione) values (${nome}, ${descrizione}) returning id`;
      uffici[nome] = u.id;
      await segna("uffici", u.id);
    }
    const servizi = {};
    for (const [nome, ufficio, wf, figli] of TIPOLOGIE) {
      const [t] = await tx`insert into servizi (nome, id_ufficio, workflow) values (${nome}, ${uffici[ufficio]}, ${wf}) returning id`;
      await segna("servizi", t.id);
      for (const f of figli) {
        const [s] = await tx`insert into servizi (nome, id_ufficio, workflow, id_padre) values (${f}, ${uffici[ufficio]}, 0, ${t.id}) returning id, id_ufficio`;
        servizi[f] = s;
        await segna("servizi", s.id);
      }
    }
    const operatori = {};
    for (const [login, ruolo, nome, cognome, sv] of OPERATORI) {
      const [o] = await tx`insert into operatori (login, ruolo, nome, cognome, email, password) values (${login}, ${ruolo}, ${nome}, ${cognome}, ${login + "@example.com"}, ${password[login]}) returning id`;
      operatori[login] = o.id;
      await segna("operatori", o.id);
      for (const s of sv) await tx`insert into servizi_operatori (id_servizio, id_operatore) values (${servizi[s].id}, ${o.id})`;
    }
    const utente = async (nome, cognome, email) => {
      const [u] = await tx`insert into utenti (nome, cognome, email) values (${nome}, ${cognome}, ${email})
        on conflict (email) do update set email = excluded.email returning id, (xmax = 0) as nuovo`;
      if (u.nuovo) await segna("utenti", u.id);
      return u.id;
    };
    const documento = async (tipo, [nome, cognome, email, serv, oggetto, giorni, mod, allegato]) => {
      await tx`select pg_advisory_xact_lock(4242, ${tipo})`;
      const [{ n }] = await tx`select coalesce(max(protocollo), 0) + 1 as n from documenti where protocollo_tipo = ${tipo}`;
      const [d] = await tx`insert into documenti (id_ufficio, id_servizio, id_utente, protocollo_tipo, protocollo, modalita_ricezione, oggetto, allegato, data)
        values (${servizi[serv].id_ufficio}, ${servizi[serv].id}, ${await utente(nome, cognome, email)}, ${tipo}, ${n}, ${mod}, ${oggetto}, ${allegato ?? ""}, ${giorno(giorni)}) returning id`;
      documenti++;
      await segna("documenti", d.id);
      return d.id;
    };
    for (const caso of DOCUMENTI) {
      const id = await documento(0, caso);
      const giorni = caso[5];
      for (const [k, [stato, login, testo]] of caso[8].entries()) {
        const quando = giorno(Math.max(0, giorni - k));
        const [a] = await tx`insert into assegnazioni (id_documento, id_operatore, stato, nota, data)
          values (${id}, ${login ? operatori[login] : null}, ${stato}, ${stato === 3 ? "" : testo ?? ""}, ${quando}) returning id`;
        if (stato === 3) await tx`insert into risposte (id_documento, id_assegnazione, testo, data_risposta) values (${id}, ${a.id}, ${testo}, ${quando})`;
      }
    }
    const idU = await documento(1, USCITA);
    await tx`insert into assegnazioni (id_documento, id_operatore, stato, data) values (${idU}, ${operatori.responsabile}, 1, ${giorno(USCITA[5])})`;
    for (const [tipo, titolo, breve, testo, serv, giorni] of EXTRA) {
      const [e] = await tx`insert into extra (tipo, titolo, breve, testo, id_servizio, data) values (${tipo}, ${titolo}, ${breve}, ${testo}, ${serv ? servizi[serv].id : null}, ${giorno(giorni)}) returning id`;
      await segna("extra", e.id);
    }
  });
  return { caricati: true, documenti };
}

class Prova extends Error {}

/**
 * Toglie i dati di esempio: le righe segnate al caricamento (o, per i caricamenti fatti prima
 * che esistesse il segno, quelle riconosciute dai nomi) e cio' che dipende da loro, cioe' i documenti
 * dei servizi di esempio e del loro storico. Non tocca mai gli amministratori, ne' uffici, servizi
 * e richiedenti che nel frattempo sono stati usati da dati veri.
 * Con { prova: true } calcola soltanto che cosa verrebbe tolto, senza cambiare nulla.
 */
export async function cancellaDatiEsempio(sql, { prova = false } = {}) {
  let esito;
  try {
    await sql.begin(async (tx) => {
      const segnati = Object.fromEntries((await tx`select tabella, array_agg(id) as ids from dati_esempio group by tabella`).map((r) => [r.tabella, r.ids]));
      const ids = (t) => segnati[t] ?? [];
      const nessunSegno = Object.keys(segnati).length === 0;
      const lista = async (q) => (await q).map((r) => r.id);

      // operatori: mai gli amministratori
      let operatori = nessunSegno
        ? await lista(tx`select id from operatori where login in ${tx(LOGIN_ESEMPIO)} and ruolo <> 0`)
        : await lista(tx`select id from operatori where id in ${tx([0, ...ids("operatori")])} and ruolo <> 0`);
      let servizi = ids("servizi"), uffici = ids("uffici"), utenti = ids("utenti"), extra = ids("extra");
      if (nessunSegno) {
        const tip = TIPOLOGIE.map((t) => t[0]), figli = TIPOLOGIE.flatMap((t) => t[3]);
        const tipologie = await lista(tx`select t.id from servizi t where t.id_padre is null and t.nome in ${tx(tip)}
          and exists (select 1 from servizi c where c.id_padre = t.id and c.nome in ${tx(figli)})`);
        servizi = [...tipologie, ...await lista(tx`select id from servizi where id_padre in ${tx([0, ...tipologie])} and nome in ${tx(figli)}`)];
        uffici = await lista(tx`select id from uffici where nome in ${tx(UFFICI.map((u) => u[0]))}`);
        utenti = await lista(tx`select id from utenti where email in ${tx([...DOCUMENTI.map((d) => d[2]), USCITA[2]])}`);
        extra = await lista(tx`select id from extra where titolo in ${tx(EXTRA.map((e) => e[1]))}`);
      }
      const S = [0, ...servizi], O = [0, ...operatori], U = [0, ...utenti];

      // documenti di esempio e tutti quelli finiti nei servizi di esempio (con storico e risposte)
      const documenti = await lista(tx`select id from documenti where id in ${tx([0, ...ids("documenti")])} or id_servizio in ${tx(S)} or id_utente in ${tx(U)}`);
      await tx`delete from documenti where id in ${tx([0, ...documenti])}`;
      // avvisi e domande di esempio; quelli veri legati a un servizio di esempio restano, per tutti i servizi
      const nExtra = (await tx`delete from extra where id in ${tx([0, ...extra])} returning id`).length;
      await tx`update extra set id_servizio = null where id_servizio in ${tx(S)}`;
      // operatori di esempio: lo storico dei documenti veri resta, senza il loro nome
      await tx`delete from servizi_operatori where id_servizio in ${tx(S)} or id_operatore in ${tx(O)}`;
      await tx`update assegnazioni set id_operatore = null where id_operatore in ${tx(O)}`;
      const nOperatori = (await tx`delete from operatori where id in ${tx(O)} and ruolo <> 0 returning id`).length;
      // servizi: prima quelli figli, poi le tipologie rimaste vuote
      let nServizi = (await tx`delete from servizi s where s.id in ${tx(S)} and s.id_padre is not null
        and not exists (select 1 from documenti d where d.id_servizio = s.id) returning id`).length;
      nServizi += (await tx`delete from servizi s where s.id in ${tx(S)} and s.id_padre is null
        and not exists (select 1 from servizi c where c.id_padre = s.id) and not exists (select 1 from documenti d where d.id_servizio = s.id) returning id`).length;
      const nUffici = (await tx`delete from uffici u where u.id in ${tx([0, ...uffici])}
        and not exists (select 1 from servizi s where s.id_ufficio = u.id) and not exists (select 1 from documenti d where d.id_ufficio = u.id) returning id`).length;
      const nUtenti = (await tx`delete from utenti u where u.id in ${tx(U)} and not exists (select 1 from documenti d where d.id_utente = u.id) returning id`).length;
      await tx`delete from dati_esempio`;
      esito = { documenti: documenti.length, operatori: nOperatori, servizi: nServizi, uffici: nUffici, utenti: nUtenti, extra: nExtra };
      if (prova) throw new Prova();
    });
  } catch (e) {
    if (!(e instanceof Prova)) throw e;
  }
  return esito;
}
