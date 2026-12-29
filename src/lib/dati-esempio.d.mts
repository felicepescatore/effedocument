import type { Sql } from "postgres";
export const LOGIN_ESEMPIO: string[];
export function datiEsempioPresenti(sql: Sql): Promise<boolean>;
export function caricaDatiEsempio(sql: Sql, hash: (p: string) => Promise<string>): Promise<{ caricati: true; documenti: number } | { caricati: false; motivo: string }>;
export type Conteggio = { documenti: number; operatori: number; servizi: number; uffici: number; utenti: number; extra: number };
export function cancellaDatiEsempio(sql: Sql, opzioni?: { prova?: boolean }): Promise<Conteggio>;
