import "server-only";
import { sql } from "./db";

export type Extra = { id: number; tipo: number; titolo: string; breve: string; testo: string; data: string; id_servizio: number | null; servizio: string | null };

export async function ultimiExtra(tipo: number, quanti = 6) {
  return sql<Extra[]>`
    select e.id, e.tipo, e.titolo, e.breve, e.testo, e.data, e.id_servizio, s.nome as servizio
    from extra e left join servizi s on s.id = e.id_servizio where e.tipo = ${tipo} and e.abilitato order by e.data desc, e.id desc limit ${quanti}`;
}
export async function extraServizio(tipo: number, idServizio: number) {
  return sql<Extra[]>`
    select e.id, e.tipo, e.titolo, e.breve, e.testo, e.data, e.id_servizio, s.nome as servizio
    from extra e left join servizi s on s.id = e.id_servizio where e.tipo = ${tipo} and e.abilitato and e.id_servizio = ${idServizio} order by e.data desc, e.id desc`;
}
export async function leggiExtra(id: number) {
  const [e] = await sql<Extra[]>`
    select e.id, e.tipo, e.titolo, e.breve, e.testo, e.data, e.id_servizio, s.nome as servizio
    from extra e left join servizi s on s.id = e.id_servizio where e.id = ${id} and e.abilitato`;
  return e ?? null;
}
/** Ricerca nelle domande frequenti (come extra_cerca.php) */
export async function cercaExtra(q: string) {
  const like = `%${q.replace(/[\\%_]/g, (c) => "\\" + c)}%`;
  return sql<Extra[]>`
    select e.id, e.tipo, e.titolo, e.breve, e.testo, e.data, e.id_servizio, s.nome as servizio
    from extra e left join servizi s on s.id = e.id_servizio
    where e.abilitato and e.tipo = 1 and (e.titolo ilike ${like} or e.breve ilike ${like} or e.testo ilike ${like}) order by e.data desc limit 50`;
}
/** Servizi attivi raggruppati per tipologia, con il numero di voci pubblicate */
export async function serviziConConteggio(tipo: number) {
  return sql<{ id: number; nome: string; tipologia: string; id_tipologia: number; totale: number }[]>`
    select s.id, s.nome, t.nome as tipologia, t.id as id_tipologia,
           (select count(*)::int from extra e where e.id_servizio = s.id and e.tipo = ${tipo} and e.abilitato) as totale
    from servizi s join servizi t on t.id = s.id_padre where s.abilitato and t.abilitato order by t.nome, s.nome`;
}
export const SEZIONI = { avvisi: { tipo: 0, titolo: "Avvisi" }, faq: { tipo: 1, titolo: "Domande frequenti" } } as const;
export const sezioneDiTipo = (tipo: number) => (tipo === 0 ? "avvisi" : "faq");
