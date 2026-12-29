import { dataIso } from "./dominio";
import { intero } from "./param";
import { REPORT, type FiltriReport } from "./report";

export function leggiFiltriReport(sp: Record<string, string | string[] | undefined>): FiltriReport | null {
  const report = intero(sp.report);
  if (report === undefined || !REPORT[report]) return null;
  const d = (k: string) => dataIso(Array.isArray(sp[k]) ? sp[k]![0] : (sp[k] as string | undefined)) ?? undefined;
  return { report, stato: intero(sp.stato), modalita: intero(sp.modalita), protocollo: intero(sp.protocollo), tipologia: intero(sp.tipologia), servizio: intero(sp.servizio), da: d("da"), a: d("a") };
}
