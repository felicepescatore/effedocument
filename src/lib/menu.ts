import { RUOLO } from "./dominio";
import { DASHBOARD } from "./percorsi";
import type { NomeIcona } from "@/components/icone";

export type Voce = { href: string; etichetta: string; icona: NomeIcona };

const DASH: Voce = { href: DASHBOARD, etichetta: "Dashboard", icona: "casa" };
const REPORT: Voce = { href: "/backoffice/report", etichetta: "Report", icona: "grafico" };

export function vociMenu(ruolo: number): Voce[] {
  if (ruolo === RUOLO.AMMINISTRATORE) return [
    DASH,
    { href: "/backoffice/admin/servizi", etichetta: "Servizi", icona: "strati" },
    { href: "/backoffice/admin/operatori", etichetta: "Operatori", icona: "tesserino" },
    { href: "/backoffice/admin/utenti", etichetta: "Utenti", icona: "persone" },
    { href: "/backoffice/admin/avvisi", etichetta: "Avvisi", icona: "megafono" },
    { href: "/backoffice/admin/faq", etichetta: "Domande frequenti", icona: "domanda" },
    REPORT,
    { href: "/backoffice/admin/configurazione", etichetta: "Configurazione", icona: "ingranaggio" },
    { href: "/backoffice/admin/esempio", etichetta: "Dati di esempio", icona: "cartella" },
  ];
  const voci: Voce[] = [
    DASH,
    { href: "/backoffice/documenti", etichetta: "Documenti", icona: "vassoio" },
  ];
  if (ruolo === RUOLO.PROTOCOLLATORE) voci.push(
    { href: "/backoffice/protocollo/ingresso", etichetta: "Protocollo in ingresso", icona: "entrata" },
    { href: "/backoffice/protocollo/uscita", etichetta: "Protocollo in uscita", icona: "uscita" },
  );
  if (ruolo === RUOLO.SUPERVISORE) voci.push(REPORT);
  return voci;
}
