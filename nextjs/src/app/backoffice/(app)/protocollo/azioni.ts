"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { sql } from "@/lib/db";
import { richiediRuolo } from "@/lib/sessione";
import { RUOLO, MODALITA_RICEZIONE, dataIso } from "@/lib/dominio";
import { controllaRichiedente, protocolla } from "@/lib/protocollo";
import { registra } from "@/lib/registro";

export type StatoProtocollo = { errore?: string; campi?: Record<string, string>; valori?: Record<string, string> };

export async function registraProtocollo(_p: StatoProtocollo, form: FormData): Promise<StatoProtocollo> {
  const op = await richiediRuolo(RUOLO.PROTOCOLLATORE);
  const v = (k: string) => String(form.get(k) ?? "").trim();
  const valori = Object.fromEntries(["tipo", "servizio", "ufficio", "modalita", "protocollo_esterno", "data_invio", "nome", "cognome", "email", "telefono", "oggetto"].map((k) => [k, v(k)]));
  const tipo = valori.tipo === "1" ? 1 : 0;
  const campi = controllaRichiedente({ nome: valori.nome, cognome: valori.cognome, email: valori.email, oggetto: valori.oggetto, allegato: form.get("allegato") }, false);

  const idServizio = Number(valori.servizio);
  const [serv] = Number.isInteger(idServizio) && idServizio > 0
    ? await sql<{ id_ufficio: number | null }[]>`select id_ufficio from servizi where id = ${idServizio} and abilitato and id_padre is not null` : [];
  if (!serv) campi.servizio = "Scegli il servizio.";
  const idUfficio = valori.ufficio ? Number(valori.ufficio) : serv?.id_ufficio ?? null;
  const modalita = Number(valori.modalita);
  if (!(modalita >= 0 && modalita < MODALITA_RICEZIONE.length)) campi.modalita = "Scegli come è arrivato o come parte il documento.";
  let dataInvio: string | null = null;
  if (valori.data_invio) { dataInvio = dataIso(valori.data_invio); if (!dataInvio) campi.data_invio = "Scrivi la data come gg/mm/aaaa."; }
  if (Object.keys(campi).length) return { errore: "Controlla i campi segnalati.", campi, valori };

  const esito = await protocolla({
    tipo, idServizio, idUfficio, modalita, protocolloEsterno: valori.protocollo_esterno, dataInvio,
    nome: valori.nome, cognome: valori.cognome, email: valori.email, telefono: valori.telefono, oggetto: valori.oggetto, allegato: form.get("allegato"),
  });
  if ("errore" in esito) return { errore: esito.errore, valori };
  await registra(`protocollo ${esito.etichetta} (${tipo ? "uscita" : "ingresso"}) registrato`, op.id);
  revalidatePath("/backoffice/documenti");
  redirect(`/backoffice/protocollo/fatto/${esito.id}`);
}
