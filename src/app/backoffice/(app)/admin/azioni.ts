"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { sql } from "@/lib/db";
import { richiediRuolo, chiudiSessioniDi } from "@/lib/sessione";
import { MIN_PASSWORD, improntaPassword, passwordTemporanea } from "@/lib/password";
import { RUOLO, RUOLI_ATTIVI, dataIso } from "@/lib/dominio";
import { limitaRegistro, registra } from "@/lib/registro";
import { MINUTI_SESSIONE, MINUTI_SESSIONE_MAX, MINUTI_SESSIONE_MIN } from "@/lib/proprietario";
import { EMAIL_RE } from "@/lib/protocollo";

type Esito = { errore?: string; ok?: string };
const admin = () => richiediRuolo(RUOLO.AMMINISTRATORE);
const t = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const idOpz = (f: FormData, k: string) => { const n = Number(f.get(k)); return Number.isInteger(n) && n > 0 ? n : null; };

/** Attiva o disattiva una riga (abilitaDisabilita della versione PHP) */
// gli argomenti delle azioni arrivano dal browser: si controllano anche se il tipo dice altro
const argomentiValidi = (id: unknown, percorso: unknown) =>
  Number.isInteger(id) && (id as number) > 0 && typeof percorso === "string" && percorso.startsWith("/backoffice/");

export async function abilita(tabella: "servizi" | "operatori" | "extra", id: number, percorso: string) {
  const op = await admin();
  if (!argomentiValidi(id, percorso)) return;
  if (tabella === "operatori" && id === op.id) return; // non ci si disattiva da soli
  if (tabella === "servizi") await sql`update servizi set abilitato = not abilitato where id = ${id}`;
  if (tabella === "operatori") { await sql`update operatori set abilitato = not abilitato where id = ${id}`; await chiudiSessioniDi(id); }
  if (tabella === "extra") await sql`update extra set abilitato = not abilitato where id = ${id}`;
  await registra(`${tabella} ${id}: attivazione cambiata`, op.id);
  revalidatePath(percorso);
}

export async function eliminaExtra(id: number, percorso: string) {
  const op = await admin();
  if (!argomentiValidi(id, percorso)) return;
  await sql`delete from extra where id = ${id}`;
  await registra(`extra ${id} eliminato`, op.id);
  revalidatePath(percorso);
}

// ---------------- servizi e tipologie ----------------
export async function salvaServizio(_p: Esito, f: FormData): Promise<Esito> {
  const op = await admin();
  const id = idOpz(f, "id");
  const nome = t(f, "nome"), padre = idOpz(f, "padre");
  const workflow = f.get("workflow") === "1" ? 1 : 0, abilitato = f.get("abilitato") === "on";
  if (!nome) return { errore: padre ? "Scrivi il nome del servizio." : "Scrivi il nome della tipologia." };
  if (padre) {
    const [p] = await sql`select 1 from servizi where id = ${padre} and id_padre is null`;
    if (!p || padre === id) return { errore: "Scegli la tipologia a cui appartiene il servizio." };
  }
  if (id) {
    if (padre) { const [figli] = await sql`select 1 from servizi where id_padre = ${id} limit 1`; if (figli) return { errore: "Questa tipologia contiene dei servizi: non può diventare a sua volta un servizio." }; }
    await sql`update servizi set nome = ${nome}, id_padre = ${padre}, workflow = ${workflow}, abilitato = ${abilitato} where id = ${id}`;
  } else {
    await sql`insert into servizi (nome, id_padre, workflow, abilitato) values (${nome}, ${padre}, ${workflow}, ${abilitato})`;
  }
  await registra(`${padre ? "servizio" : "tipologia"} "${nome}" ${id ? "modificato" : "inserito"}`, op.id);
  redirect("/backoffice/admin/servizi?fatto=1");
}

// ---------------- operatori ----------------
export async function salvaOperatore(_p: Esito, f: FormData): Promise<Esito> {
  const op = await admin();
  const id = idOpz(f, "id");
  const nome = t(f, "nome"), cognome = t(f, "cognome"), email = t(f, "email"), login = t(f, "login");
  // la password scritta dall'amministratore e' sempre temporanea; la propria si cambia da "Password"
  const password = id && id === op.id ? "" : String(f.get("password") ?? "");
  const ruolo = Number(f.get("ruolo"));
  const abilitato = f.get("abilitato") === "on";
  const servizi = f.getAll("servizi").map(Number).filter((n) => Number.isInteger(n) && n > 0);
  if (!nome || !cognome) return { errore: "Scrivi nome e cognome." };
  if (!/^[A-Za-z0-9._@-]{3,40}$/.test(login)) return { errore: "Il nome utente deve avere da 3 a 40 caratteri tra lettere, numeri e . _ - @" };
  if (email && !EMAIL_RE.test(email)) return { errore: "L'indirizzo email non è valido." };
  if (!(RUOLI_ATTIVI as readonly number[]).includes(ruolo)) return { errore: "Scegli il ruolo." };
  if (!id && password.length < MIN_PASSWORD) return { errore: `La password deve avere almeno ${MIN_PASSWORD} caratteri.` };
  if (id && password && password.length < MIN_PASSWORD) return { errore: `La nuova password deve avere almeno ${MIN_PASSWORD} caratteri.` };
  if (password.length > 200) return { errore: "La password è troppo lunga." };
  if (id === op.id && (ruolo !== RUOLO.AMMINISTRATORE || !abilitato)) return { errore: "Non puoi togliere a te stesso il ruolo di amministratore né disattivarti." };
  const [doppio] = await sql`select 1 from operatori where lower(login) = lower(${login}) and id <> ${id ?? 0}`;
  if (doppio) return { errore: `Il nome utente "${login}" è già usato da un altro operatore.` };

  const hash = password ? await improntaPassword(password) : null;
  await sql.begin(async (tx) => {
    let idOp = id;
    if (id) {
      await tx`update operatori set nome = ${nome}, cognome = ${cognome}, email = ${email}, login = ${login}, ruolo = ${ruolo}, abilitato = ${abilitato}
               ${hash ? tx`, password = ${hash}, cambio_password = true` : tx``} where id = ${id}`;
    } else {
      const [r] = await tx<{ id: number }[]>`insert into operatori (nome, cognome, email, login, ruolo, abilitato, password, cambio_password)
        values (${nome}, ${cognome}, ${email}, ${login}, ${ruolo}, ${abilitato}, ${hash}, true) returning id`;
      idOp = r.id;
    }
    await tx`delete from servizi_operatori where id_operatore = ${idOp}`;
    // i servizi contano per responsabili, collaboratori e supervisori
    if ([RUOLO.RESPONSABILE, RUOLO.COLLABORATORE, RUOLO.SUPERVISORE].includes(ruolo as 1 | 2 | 5))
      for (const s of new Set(servizi)) await tx`insert into servizi_operatori (id_servizio, id_operatore) values (${s}, ${idOp}) on conflict do nothing`;
  });
  // nuova password o operatore disattivato: le sue sessioni aperte si chiudono
  if (id && (hash || !abilitato)) await chiudiSessioniDi(id);
  await registra(`operatore "${login}" ${id ? "modificato" : "inserito"}`, op.id);
  redirect("/backoffice/admin/operatori?fatto=1");
}

/**
 * Reset della password di un operatore: il sito genera una password temporanea, la mostra una volta sola
 * all'amministratore e chiude le sessioni dell'operatore, che al prossimo accesso deve sceglierne una sua.
 */
export async function reimpostaPassword(_p: Esito & { password?: string }, f: FormData): Promise<Esito & { password?: string }> {
  const io = await admin();
  const id = idOpz(f, "id");
  if (!id) return { errore: "Operatore non trovato." };
  if (id === io.id) return { errore: "La tua password la cambi da «Password», in fondo al menu." };
  const [o] = await sql<{ login: string; ruolo: number }[]>`select login, ruolo from operatori where id = ${id}`;
  if (!o) return { errore: "Operatore non trovato." };
  const password = passwordTemporanea();
  await sql`update operatori set password = ${await improntaPassword(password)}, cambio_password = true where id = ${id}`;
  await chiudiSessioniDi(id);
  await registra(`password temporanea impostata per "${o.login}"`, io.id);
  return { ok: `Password temporanea per ${o.login}`, password };
}

// ---------------- avvisi e domande frequenti ----------------
export async function salvaExtra(_p: Esito, f: FormData): Promise<Esito> {
  const op = await admin();
  const id = idOpz(f, "id");
  const tipo = f.get("tipo") === "1" ? 1 : 0;
  const titolo = t(f, "titolo"), breve = t(f, "breve"), testo = t(f, "testo"), servizio = idOpz(f, "servizio"), abilitato = f.get("abilitato") === "on";
  const data = dataIso(t(f, "data")) ?? new Date().toISOString().slice(0, 10);
  if (!titolo) return { errore: tipo ? "Scrivi la domanda." : "Scrivi il titolo dell'avviso." };
  if (!testo) return { errore: tipo ? "Scrivi la risposta." : "Scrivi il testo dell'avviso." };
  if (id) await sql`update extra set titolo = ${titolo}, breve = ${breve}, testo = ${testo}, id_servizio = ${servizio}, abilitato = ${abilitato}, data = ${data} where id = ${id} and tipo = ${tipo}`;
  else await sql`insert into extra (tipo, titolo, breve, testo, id_servizio, abilitato, data) values (${tipo}, ${titolo}, ${breve}, ${testo}, ${servizio}, ${abilitato}, ${data})`;
  await registra(`${tipo ? "domanda frequente" : "avviso"} "${titolo}" ${id ? "modificato" : "inserito"}`, op.id);
  redirect(`/backoffice/admin/${tipo ? "faq" : "avvisi"}?fatto=1`);
}

// ---------------- configurazione ----------------
export async function salvaOrganizzazione(_p: Esito, f: FormData): Promise<Esito> {
  const op = await admin();
  const ente = t(f, "ente"), sigla = t(f, "sigla");
  if (!ente) return { errore: "Scrivi il nome dell'organizzazione." };
  if (!/^[A-Za-z]{1,4}$/.test(sigla)) return { errore: "La sigla deve avere da 1 a 4 lettere: precede il numero di protocollo." };
  await sql`insert into configurazione (id, ente, ente_sigla) values (1, ${ente}, ${sigla})
            on conflict (id) do update set ente = excluded.ente, ente_sigla = excluded.ente_sigla`;
  await registra("dati dell'organizzazione aggiornati", op.id);
  revalidatePath("/", "layout");
  return { ok: "Dati dell'organizzazione salvati." };
}

export async function salvaSicurezza(_p: Esito, f: FormData): Promise<Esito> {
  const op = await admin();
  const minuti = Number(t(f, "scadenza_minuti") || MINUTI_SESSIONE);
  if (!Number.isInteger(minuti) || minuti < MINUTI_SESSIONE_MIN || minuti > MINUTI_SESSIONE_MAX) return { errore: `La scadenza della sessione deve essere tra ${MINUTI_SESSIONE_MIN} e ${MINUTI_SESSIONE_MAX} minuti.` };
  await sql`insert into configurazione (id, scadenza_minuti) values (1, ${minuti}) on conflict (id) do update set scadenza_minuti = excluded.scadenza_minuti`;
  await registra(`scadenza della sessione impostata a ${minuti} minuti`, op.id);
  return { ok: `Scadenza salvata: ${minuti} minuti senza attività.` };
}

// ---------------- casella di invio ----------------
/** Indirizzo dentro "Nome <indirizzo>", oppure l'intero testo. */
const indirizzoDi = (m: string) => (m.match(/<([^<>]+)>\s*$/)?.[1] ?? m).trim();

export async function salvaCasella(_p: Esito, f: FormData): Promise<Esito> {
  const op = await admin();
  const host = t(f, "smtp_host").toLowerCase(), porta = Number(t(f, "smtp_porta") || 587), tls = f.get("smtp_tls") === "on";
  const utente = t(f, "smtp_utente"), password = String(f.get("smtp_password") ?? ""), mittente = t(f, "email_mittente");
  if (host && !/^[a-z0-9.-]{3,200}$/.test(host)) return { errore: "Il server non è valido: scrivi solo il nome, ad esempio smtp.dominio.it" };
  if (!Number.isInteger(porta) || porta < 1 || porta > 65535) return { errore: "La porta deve essere un numero, di solito 587 o 465." };
  if (mittente && (mittente.length > 200 || !EMAIL_RE.test(indirizzoDi(mittente)))) return { errore: "Il mittente non è valido: scrivi un indirizzo, oppure Nome <indirizzo>." };
  if (host && !mittente && !EMAIL_RE.test(utente)) return { errore: "Scrivi il mittente: l'utente della casella non è un indirizzo email." };
  if (password.length > 300) return { errore: "La password è troppo lunga." };
  if (host) {
    await sql`insert into configurazione (id, smtp_host, smtp_porta, smtp_tls, smtp_utente, email_mittente) values (1, ${host}, ${porta}, ${tls}, ${utente}, ${mittente})
              on conflict (id) do update set smtp_host = excluded.smtp_host, smtp_porta = excluded.smtp_porta, smtp_tls = excluded.smtp_tls,
              smtp_utente = excluded.smtp_utente, email_mittente = excluded.email_mittente`;
    // la password salvata non si mostra mai: si cambia solo scrivendone una nuova
    if (password) await sql`update configurazione set smtp_password = ${password} where id = 1`;
  } else {
    await sql`insert into configurazione (id, email_mittente) values (1, ${mittente}) on conflict (id) do update set smtp_host = '', smtp_utente = '', smtp_password = '', email_mittente = excluded.email_mittente`;
  }
  await registra(host ? `configurazione email impostata (${host}:${porta})` : "configurazione email tolta", op.id);
  return { ok: host ? "Configurazione email salvata. Prova a inviare un'email qui sotto." : "Configurazione email tolta: le risposte non partono più per email." };
}

export async function provaCasella(_p: Esito, f: FormData): Promise<Esito> {
  const op = await admin();
  const a = t(f, "prova_a");
  if (!EMAIL_RE.test(a)) return { errore: "Scrivi l'indirizzo a cui mandare la prova." };
  const { casellaInvio, inviaEmail } = await import("@/lib/email");
  const c = await casellaInvio();
  if (c.origine === "nessuna") return { errore: "Prima salva la configurazione email." };
  try {
    await inviaEmail({ a, oggetto: "Prova di invio da eFFe Document", testo: "Se leggi questo messaggio, la configurazione email di eFFe Document funziona." }, c);
  } catch (e) {
    await registra(`prova della configurazione email non riuscita`, op.id);
    return { errore: `Invio non riuscito: ${String((e as Error).message).slice(0, 300)}` };
  }
  await registra(`email di prova inviata a ${a}`, op.id);
  return { ok: `Email di prova inviata a ${a}. Se non arriva, controlla anche la posta indesiderata.` };
}

// ---------------- dati di esempio ----------------
export async function caricaEsempio(_p: Esito, f: FormData): Promise<Esito> {
  const op = await admin();
  if (f.get("conferma") !== "on") return { errore: "Spunta la casella per confermare." };
  const { caricaDatiEsempio } = await import("@/lib/dati-esempio.mjs");
  const r = await caricaDatiEsempio(sql, improntaPassword);
  if (!r.caricati) return { errore: r.motivo };
  await registra(`dati di esempio caricati (${r.documenti} documenti)`, op.id);
  revalidatePath("/", "layout");
  redirect(`/backoffice/admin/esempio?caricati=${r.documenti}`);
}

export async function cancellaEsempio(_p: Esito, f: FormData): Promise<Esito> {
  const op = await admin();
  if (f.get("conferma") !== "on") return { errore: "Spunta la casella per confermare." };
  const { cancellaDatiEsempio } = await import("@/lib/dati-esempio.mjs");
  const r = await cancellaDatiEsempio(sql);
  await registra(`dati di esempio cancellati: ${r.documenti} documenti, ${r.operatori} operatori, ${r.servizi} servizi, ${r.utenti} utenti, ${r.extra} avvisi e domande`, op.id);
  revalidatePath("/", "layout");
  redirect(`/backoffice/admin/esempio?cancellati=1`);
}

// ---------------- modalita' demo ----------------
export async function impostaDemo(_p: Esito, f: FormData): Promise<Esito> {
  const op = await admin();
  const attiva = f.get("attiva") === "1";
  if (attiva && f.get("conferma") !== "on") return { errore: "Spunta la casella per confermare." };
  await sql`insert into configurazione (id, demo) values (1, ${attiva}) on conflict (id) do update set demo = excluded.demo`;
  if (attiva) {
    const { ripristinaDemo } = await import("@/lib/demo");
    await ripristinaDemo();
  }
  await registra(`modalità demo ${attiva ? "attivata" : "disattivata"}`, op.id);
  revalidatePath("/", "layout");
  redirect(`/backoffice/admin/esempio?demo=${attiva ? 1 : 0}`);
}

export async function salvaRegistroDemo(_p: Esito, f: FormData): Promise<Esito> {
  const op = await admin();
  const { REGISTRO_DEMO_MIN, REGISTRO_DEMO_MAX } = await import("@/lib/demo");
  const n = Number(t(f, "demo_registro"));
  if (!Number.isInteger(n) || n < REGISTRO_DEMO_MIN || n > REGISTRO_DEMO_MAX)
    return { errore: `Scrivi un numero intero da ${REGISTRO_DEMO_MIN} a ${REGISTRO_DEMO_MAX.toLocaleString("it-IT")}.` };
  await sql`update configurazione set demo_registro = ${n} where id = 1`;
  await registra(`limite del registro in modalità demo: ${n} operazioni`, op.id);
  await limitaRegistro();
  revalidatePath("/backoffice/admin/esempio");
  return { ok: "Limite salvato." };
}

export async function ripristinaDemoOra(): Promise<Esito> {
  const op = await admin();
  const { demoAttiva, ripristinaDemo } = await import("@/lib/demo");
  if (!(await demoAttiva())) return { errore: "La modalità demo non è attiva." };
  await ripristinaDemo();
  await registra("demo ripristinata a mano", op.id);
  revalidatePath("/", "layout");
  redirect("/backoffice/admin/esempio?ripristinata=1");
}
