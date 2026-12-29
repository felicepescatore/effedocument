"use server";
import bcrypt from "bcryptjs";
import { sql } from "@/lib/db";
import { richiediRuolo } from "@/lib/sessione";
import { registra } from "@/lib/registro";

export async function cambiaPassword(_p: { errore?: string; ok?: string }, form: FormData) {
  const op = await richiediRuolo();
  const attuale = String(form.get("attuale") ?? "");
  const nuova = String(form.get("nuova") ?? "");
  const conferma = String(form.get("conferma") ?? "");
  const [r] = await sql<{ password: string }[]>`select password from operatori where id = ${op.id}`;
  if (!r || !(await bcrypt.compare(attuale, r.password))) return { errore: "La password attuale non è corretta." };
  if (nuova.length < 8) return { errore: "La nuova password deve avere almeno 8 caratteri." };
  if (nuova !== conferma) return { errore: "Le due nuove password non coincidono." };
  await sql`update operatori set password = ${await bcrypt.hash(nuova, 10)} where id = ${op.id}`;
  await registra("password cambiata", op.id);
  return { ok: "Password cambiata. Usala dal prossimo accesso." };
}
