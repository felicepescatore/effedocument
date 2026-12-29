"use server";
import { sql } from "@/lib/db";
import { richiediRuolo, chiudiSessioniDi } from "@/lib/sessione";
import { registra } from "@/lib/registro";
import { operatoreDiProva } from "@/lib/demo";
import { MIN_PASSWORD, improntaPassword, verificaPassword } from "@/lib/password";

export async function cambiaPassword(_p: { errore?: string; ok?: string }, form: FormData) {
  const op = await richiediRuolo();
  if (await operatoreDiProva(op.login)) return { errore: "Sito dimostrativo: la password degli operatori di prova non si può cambiare, così resta valida per tutti." };
  const attuale = String(form.get("attuale") ?? "");
  const nuova = String(form.get("nuova") ?? "");
  const conferma = String(form.get("conferma") ?? "");
  const [r] = await sql<{ password: string }[]>`select password from operatori where id = ${op.id}`;
  if (!(await verificaPassword(attuale, r?.password))) return { errore: "La password attuale non è corretta." };
  if (nuova.length < MIN_PASSWORD || nuova.length > 200) return { errore: `La nuova password deve avere almeno ${MIN_PASSWORD} caratteri.` };
  if (nuova !== conferma) return { errore: "Le due nuove password non coincidono." };
  await sql`update operatori set password = ${await improntaPassword(nuova)}, cambio_password = false where id = ${op.id}`;
  await chiudiSessioniDi(op.id, true); // resta aperta solo questa
  await registra("password cambiata", op.id);
  return { ok: "Password cambiata. Le altre sessioni aperte con il tuo utente sono state chiuse." };
}
