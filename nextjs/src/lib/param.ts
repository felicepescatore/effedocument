/** Legge un intero da un parametro di ricerca; undefined se assente, vuoto o -1. */
export function intero(v: string | string[] | undefined): number | undefined {
  const s = Array.isArray(v) ? v[0] : v;
  if (s === undefined || s === "" || s === "-1") return undefined;
  const n = Number(s);
  return Number.isInteger(n) ? n : undefined;
}
export function testo(v: string | string[] | undefined): string { return (Array.isArray(v) ? v[0] : v)?.trim() ?? ""; }
