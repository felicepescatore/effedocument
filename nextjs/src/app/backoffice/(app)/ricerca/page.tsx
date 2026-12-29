import type { Metadata } from "next";
import { richiediRuolo, RUOLI_DOCUMENTI } from "@/lib/sessione";
import { cercaDocumenti, sigla } from "@/lib/dati";
import { sql } from "@/lib/db";
import { dataIso } from "@/lib/dominio";
import { testo } from "@/lib/param";
import { Testata, Messaggio } from "@/components/Pagina";
import { TabellaDocumenti } from "@/components/TabellaDocumenti";
import { Icona } from "@/components/icone";

export const metadata: Metadata = { title: "Ricerca" };

type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function Ricerca({ searchParams }: { searchParams: SP }) {
  const op = await richiediRuolo(...RUOLI_DOCUMENTI);
  const sp = await searchParams;
  const per = testo(sp.per) || "protocollo";
  const q = testo(sp.q);
  const s = await sigla();

  let errore = "";
  let righe: Awaited<ReturnType<typeof cercaDocumenti>> | null = null;
  let richiedenti: { id: number; nome: string; cognome: string; email: string }[] = [];
  if (q) {
    if (per === "protocollo") {
      // accetta sia "17" sia "av17"
      const n = Number(q.toLowerCase().replace(s.toLowerCase(), "").trim());
      if (Number.isInteger(n) && n > 0) righe = await cercaDocumenti(op, { protocollo: n });
      else errore = `Scrivi il numero di protocollo, ad esempio 17 o ${s}17.`;
    } else if (per === "data") {
      const d = dataIso(q);
      if (d) righe = await cercaDocumenti(op, { data: d });
      else errore = "Scrivi la data come gg/mm/aaaa.";
    } else {
      const like = `%${q.replace(/[\\%_]/g, (c) => "\\" + c)}%`;
      richiedenti = await sql`select id, nome, cognome, email from utenti where nome ilike ${like} or cognome ilike ${like} or email ilike ${like} order by cognome, nome limit 30`;
      const scelto = Number(testo(sp.utente));
      if (scelto) righe = await cercaDocumenti(op, { utente: scelto });
      else if (richiedenti.length === 1) righe = await cercaDocumenti(op, { utente: richiedenti[0].id });
    }
  }

  return (
    <>
      <Testata titolo="Ricerca" />
      <div className="contenuto">
        <section className="pannello">
          <h2>Trova un documento</h2>
          <form className="filtri" method="get">
            <label className="nascosto" htmlFor="per">Cerca per</label>
            <select id="per" name="per" defaultValue={per}>
              <option value="protocollo">Per numero di protocollo</option>
              <option value="data">Per data di protocollo</option>
              <option value="utente">Per richiedente</option>
            </select>
            <label className="nascosto" htmlFor="q">Testo da cercare</label>
            <input id="q" name="q" type="search" defaultValue={q} placeholder={per === "data" ? "gg/mm/aaaa" : per === "utente" ? "Nome, cognome o email" : `Es. ${s}17`} />
            <button type="submit"><Icona nome="cerca" />Cerca</button>
          </form>
          {errore && <Messaggio tipo="errore">{errore}</Messaggio>}
          {per === "utente" && q && richiedenti.length > 1 && (
            <div className="filtri">
              <span className="sotto">Più richiedenti corrispondono:</span>
              {richiedenti.map((u) => (
                <a key={u.id} className="bottone secondario piccolo-btn" href={`?per=utente&q=${encodeURIComponent(q)}&utente=${u.id}`}>
                  {`${u.nome} ${u.cognome}`.trim() || u.email}
                </a>
              ))}
            </div>
          )}
          {per === "utente" && q && richiedenti.length === 0 && <p className="vuoto">Nessun richiedente trovato.</p>}
          {righe && <TabellaDocumenti righe={righe} op={op} sigla={s} vuoto="Nessun documento trovato tra quelli che puoi vedere." />}
        </section>
      </div>
    </>
  );
}
