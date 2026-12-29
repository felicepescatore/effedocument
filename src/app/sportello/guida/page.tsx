import type { Metadata } from "next";
import { GUIDA_UTENTE } from "../../guida/contenuto";
import { TestoGuida, type VoceIndice } from "@/components/TestoGuida";

export const metadata: Metadata = { title: "Guida utente" };

const INDICE: VoceIndice[] = [
  ["sportello", "Lo sportello", []],
  ["invia", "Inviare un documento", [["consigli", "Prima di inviare"]]],
  ["protocollo", "Il numero di protocollo", []],
  ["dopo", "Che cosa succede dopo", []],
  ["domande", "Domande frequenti e avvisi", []],
];

/** Guida utente: pubblica, dentro lo sportello, per chi invia richieste e documenti. */
export default function GuidaUtente() {
  return <TestoGuida dentroArea variante="sportello" titolo="Guida utente" indice={INDICE} html={GUIDA_UTENTE}
    sommario="Come inviare una richiesta o un documento dallo sportello, che cosa significa il numero di protocollo e che cosa succede dopo." />;
}
