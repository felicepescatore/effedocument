import type { Metadata } from "next";
import { richiediRuolo } from "@/lib/sessione";
import { GUIDA } from "../../../guida/contenuto";
import { TestoGuida, type VoceIndice } from "@/components/TestoGuida";

export const metadata: Metadata = { title: "Guida di sistema" };

const INDICE: VoceIndice[] = [
  ["introduzione", "Introduzione", []],
  ["per-iniziare", "Per iniziare", [["avvio", "Il primo accesso"], ["configura", "Configura l'organizzazione"], ["prova", "Prova con i dati di esempio"], ["demo-pubblica", "Demo pubblica"], ["ripulisci", "Ripartire puliti"], ["se-non-entri", "Se qualcuno non entra"]]],
  ["pubblicazione", "Pubblicazione", []],
  ["workflow", "I workflow", [["wf-semplice", "Workflow semplice"], ["wf-avanzato", "Workflow avanzato"]]],
  ["protocollo", "Il numero di protocollo", []],
  ["backoffice", "Back office", [["dashboard", "Dashboard e uscita"], ["password", "Password e primo accesso"], ["amministratore", "Amministratore"], ["casella", "Configurazione email"], ["dati-esempio", "Dati di esempio"], ["responsabile", "Responsabile del servizio"], ["protocollatore", "Protocollatore"], ["collaboratore", "Collaboratore"], ["supervisore", "Supervisore"], ["report", "Report"]]],
  ["demo", "Modalità demo", []],
  ["sportello-utenti", "Lo sportello", []],
];

/** Guida di sistema: per chi lavora nell'area operatori e per chi amministra il sito. */
export default async function GuidaSistema() {
  await richiediRuolo();
  return <TestoGuida dentroArea titolo="Guida di sistema" indice={INDICE} html={GUIDA}
    sommario="Come funziona il sistema per chi lo usa e lo amministra: primo avvio, workflow, numero di protocollo, ruoli, configurazione, report e modalità demo." />;
}
