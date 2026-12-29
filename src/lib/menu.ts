import { RUOLO } from "./dominio";
import { DASHBOARD } from "./percorsi";
import type { NomeIcona } from "@/components/icone";

export type Voce = { href: string; etichetta: string; icona: NomeIcona };

const DASH: Voce = { href: DASHBOARD, etichetta: "Dashboard", icona: "casa" };

export function vociMenu(ruolo: number): Voce[] {
  if (ruolo === RUOLO.AMMINISTRATORE) return [
    DASH,
    { href: "/backoffice/admin/servizi", etichetta: "Servizi", icona: "strati" },
    { href: "/backoffice/admin/uffici", etichetta: "Uffici", icona: "edificio" },
    { href: "/backoffice/admin/operatori", etichetta: "Operatori", icona: "tesserino" },
    { href: "/backoffice/admin/utenti", etichetta: "Utenti", icona: "persone" },
    { href: "/backoffice/admin/avvisi", etichetta: "Avvisi", icona: "megafono" },
    { href: "/backoffice/admin/faq", etichetta: "Domande frequenti", icona: "domanda" },
    { href: "/backoffice/admin/configurazione", etichetta: "Configurazione", icona: "ingranaggio" },
    { href: "/backoffice/admin/esempio", etichetta: "Dati di esempio", icona: "cartella" },
  ];
  if (ruolo === RUOLO.REPORT) return [DASH, { href: "/backoffice/report", etichetta: "Report", icona: "grafico" }];
  const voci: Voce[] = [
    DASH,
    { href: "/backoffice/documenti", etichetta: "Documenti", icona: "vassoio" },
    { href: "/backoffice/ricerca", etichetta: "Ricerca", icona: "cerca" },
  ];
  if (ruolo === RUOLO.PROTOCOLLATORE) voci.push(
    { href: "/backoffice/protocollo/ingresso", etichetta: "Protocollo in ingresso", icona: "entrata" },
    { href: "/backoffice/protocollo/uscita", etichetta: "Protocollo in uscita", icona: "uscita" },
  );
  return voci;
}
