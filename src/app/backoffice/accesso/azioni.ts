"use server";
import { redirect } from "next/navigation";
import { sql } from "@/lib/db";
import { PAGINA_NUOVA_PASSWORD, apriSessione, paginaIniziale } from "@/lib/sessione";
import { configurazione } from "@/lib/dati";
import { registra } from "@/lib/registro";
import { verificaLdap } from "@/lib/ldap";
import { verificaPassword } from "@/lib/password";
import { TroppiTentativi, azzera, conta } from "@/lib/proprietario";
import { indirizzoRete } from "@/lib/rete";

export type StatoAccesso = { errore?: string; login?: string };

export async function accedi(_prima: StatoAccesso, form: FormData): Promise<StatoAccesso> {
  const login = String(form.get("login") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!login || !password) return { errore: "Inserisci nome utente e password.", login };

  let tentativo: string;
  try { tentativo = await conta(sql, `accesso:${await indirizzoRete()}`); }
  catch (e) {
    if (e instanceof TroppiTentativi) return { errore: "Troppi tentativi: riprova tra un quarto d'ora.", login };
    return { errore: "Il database non risponde: riprova tra poco.", login };
  }

  const [op] = await sql<{ id: number; ruolo: number; password: string; cambio_password: boolean }[]>`
    select id, ruolo, password, cambio_password from operatori where lower(login) = lower(${login}) and abilitato`;
  const conf = await configurazione();
  // l'amministratore entra sempre con la password locale, anche con LDAP attivo
  const valido = op && conf.ldap && op.ruolo !== 0
    ? await verificaLdap(conf, login, password)
    : await verificaPassword(password, op?.password);
  if (!op || !valido) {
    await registra(`accesso non riuscito per "${login.slice(0, 40)}"`);
    return { errore: "Nome utente o password non corretti.", login };
  }
  await azzera(sql, tentativo);
  await apriSessione(op.id);
  await registra("accesso", op.id);
  // con la password temporanea data dall'amministratore si sceglie subito quella nuova (non con LDAP)
  redirect(op.cambio_password && !(conf.ldap && op.ruolo !== 0) ? PAGINA_NUOVA_PASSWORD : paginaIniziale(op.ruolo));
}
