"use server";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { sql } from "@/lib/db";
import { apriSessione, paginaIniziale } from "@/lib/sessione";
import { configurazione } from "@/lib/dati";
import { registra } from "@/lib/registro";
import { verificaLdap } from "@/lib/ldap";

export type StatoAccesso = { errore?: string; login?: string };

export async function accedi(_prima: StatoAccesso, form: FormData): Promise<StatoAccesso> {
  const login = String(form.get("login") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!login || !password) return { errore: "Inserisci nome utente e password.", login };

  const [op] = await sql<{ id: number; ruolo: number; password: string }[]>`
    select id, ruolo, password from operatori where lower(login) = lower(${login}) and abilitato`;
  const conf = await configurazione();

  let valido = false;
  if (op) {
    // l'amministratore entra sempre con la password locale, anche con LDAP attivo
    if (conf.ldap && op.ruolo !== 0) valido = await verificaLdap(conf, login, password);
    else valido = op.password !== "" && (await bcrypt.compare(password, op.password));
  } else {
    await bcrypt.compare(password, "$2b$10$KAvSmR6KN95DOcK/TbD8j.8Yz0OBrdGNkLJCkvhgKEFIgpF3e/4d6"); // tempi uguali
  }
  if (!op || !valido) {
    await registra(`accesso non riuscito per "${login}"`);
    return { errore: "Nome utente o password non corretti.", login };
  }
  await apriSessione(op.id);
  await registra("accesso", op.id);
  redirect(paginaIniziale(op.ruolo));
}
