"use server";
import { redirect } from "next/navigation";
import { sql } from "@/lib/db";
import { DASHBOARD, chiudiSessioniDi, operatoreDaCompletare } from "@/lib/sessione";
import { registra } from "@/lib/registro";
import { MIN_PASSWORD, improntaPassword, verificaPassword } from "@/lib/password";

/** Al primo accesso con la password temporanea l'operatore ne sceglie una sua. */
export async function scegliPassword(_p: { errore?: string }, form: FormData): Promise<{ errore?: string }> {
  const op = await operatoreDaCompletare();
  if (!op) redirect("/backoffice/accesso");
  const nuova = String(form.get("nuova") ?? "");
  const conferma = String(form.get("conferma") ?? "");
  if (nuova.length < MIN_PASSWORD || nuova.length > 200) return { errore: `La nuova password deve avere almeno ${MIN_PASSWORD} caratteri.` };
  if (nuova !== conferma) return { errore: "Le due password non coincidono." };
  const [r] = await sql<{ password: string }[]>`select password from operatori where id = ${op.id}`;
  if (await verificaPassword(nuova, r?.password)) return { errore: "Scegli una password diversa da quella temporanea." };
  await sql`update operatori set password = ${await improntaPassword(nuova)}, cambio_password = false where id = ${op.id}`;
  await chiudiSessioniDi(op.id, true); // resta aperta solo questa
  await registra("password temporanea sostituita", op.id);
  redirect(DASHBOARD);
}
