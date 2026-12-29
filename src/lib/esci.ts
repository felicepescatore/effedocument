"use server";
import { redirect } from "next/navigation";
import { chiudiSessione } from "./sessione";

/** Chiude la sessione dell'operatore, da qualunque pagina. */
export async function esci() {
  await chiudiSessione();
  redirect("/backoffice/accesso?uscito=1");
}
