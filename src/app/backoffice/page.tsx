import { redirect } from "next/navigation";
import { operatoreCorrente, paginaIniziale } from "@/lib/sessione";

export default async function Backoffice() {
  const op = await operatoreCorrente();
  redirect(op ? paginaIniziale(op.ruolo) : "/backoffice/accesso");
}
