import { dataIso } from "./dominio";
import { intero } from "./param";
import type { FiltriReport } from "./report";

export function leggiFiltriReport(sp: Record<string, string | string[] | undefined>): FiltriReport | null {
  const gruppo = intero(sp.gruppo), tipo = intero(sp.tipo);
  if (gruppo === undefined || tipo === undefined) return null;
  const d = (k: string) => dataIso(Array.isArray(sp[k]) ? sp[k]![0] : (sp[k] as string | undefined)) ?? undefined;
  return { gruppo, tipo, ufficio: intero(sp.ufficio), modalita: intero(sp.modalita), protocollo: intero(sp.protocollo), tipologia: intero(sp.tipologia), servizio: intero(sp.servizio), da: d("da"), a: d("a") };
}
