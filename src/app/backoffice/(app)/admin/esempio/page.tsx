import type { Metadata } from "next";
import { sql } from "@/lib/db";
import { richiediRuolo } from "@/lib/sessione";
import { RUOLO } from "@/lib/dominio";
import { cancellaDatiEsempio, datiEsempioPresenti } from "@/lib/dati-esempio.mjs";
import { Testata, Messaggio } from "@/components/Pagina";
import { ModuloAzione } from "@/components/ModuloAzione";
import { caricaEsempio, cancellaEsempio } from "../azioni";

export const metadata: Metadata = { title: "Dati di esempio" };

const voci = (c: Record<string, number>) => ([
  [c.documenti, "documenti", "documento"], [c.operatori, "operatori", "operatore"], [c.servizi, "servizi e tipologie", "servizio o tipologia"],
  [c.uffici, "uffici", "ufficio"], [c.utenti, "richiedenti", "richiedente"], [c.extra, "avvisi e domande frequenti", "avviso o domanda frequente"],
] as [number, string, string][]).filter(([n]) => n > 0);

function Elenco({ c }: { c: Record<string, number> }) {
  const l = voci(c);
  if (!l.length) return <p className="vuoto">Niente.</p>;
  return <ul className="conteggi">{l.map(([n, molti, uno]) => <li key={molti}><strong>{n}</strong> {n === 1 ? uno : molti}</li>)}</ul>;
}

export default async function DatiEsempio({ searchParams }: { searchParams: Promise<{ caricati?: string; cancellati?: string }> }) {
  await richiediRuolo(RUOLO.AMMINISTRATORE);
  const sp = await searchParams;
  const presenti = await datiEsempioPresenti(sql);
  // che cosa c'e' gia' nel database (gli amministratori non contano)
  const [esistenti] = await sql<Record<string, number>[]>`
    select (select count(*)::int from documenti) documenti, (select count(*)::int from operatori where ruolo <> 0) operatori,
           (select count(*)::int from servizi) servizi, (select count(*)::int from uffici) uffici,
           (select count(*)::int from utenti) utenti, (select count(*)::int from extra) extra`;
  const daTogliere = presenti ? await cancellaDatiEsempio(sql, { prova: true }) : null;
  const ciSonoDati = voci(esistenti).length > 0;

  return (
    <>
      <Testata titolo="Dati di esempio" />
      <div className="contenuto">
        {sp.caricati && <Messaggio>Dati di esempio caricati: {Number(sp.caricati)} documenti, 5 operatori, 3 uffici, 3 tipologie con 5 servizi, avvisi e domande frequenti. Per provarli esci ed entra per esempio come «responsabile», password «responsabile».</Messaggio>}
        {sp.cancellati && <Messaggio>Dati di esempio cancellati. Gli amministratori e i dati che non venivano dall&apos;esempio sono rimasti.</Messaggio>}

        <section className="pannello pannello-stretto">
          <h2>Che cosa contengono</h2>
          <p>Gli stessi dati della demo: 3 uffici, 3 tipologie con 5 servizi (una con workflow avanzato), un operatore per ruolo, 9 documenti in stati diversi con il loro storico, avvisi e domande frequenti. Servono per esplorare il sistema senza inserire tutto a mano.</p>
          <p className="sotto">Gli operatori di prova sono protocollo, responsabile, collaboratore, supervisore e report, con password uguale al nome utente. Gli amministratori non fanno parte dei dati di esempio e non vengono mai toccati.</p>
        </section>

        {!presenti ? (
          <section className="pannello pannello-stretto">
            <h2>Carica i dati di esempio</h2>
            {ciSonoDati && (
              <Messaggio tipo="errore">
                <p style={{ margin: 0 }}><strong>Il database contiene già dei dati.</strong> I dati di esempio si aggiungerebbero a questi e si mescolerebbero con loro: compariranno insieme negli elenchi, nelle ricerche e nei report, e i nuovi documenti di esempio prenderanno i numeri di protocollo successivi a quelli esistenti.</p>
                <p style={{ margin: "8px 0 4px" }}>Ci sono già:</p>
                <Elenco c={esistenti} />
              </Messaggio>
            )}
            <ModuloAzione azione={caricaEsempio} pulsante="Carica i dati di esempio">
              <p className="sotto">Potrai toglierli in qualsiasi momento da questa pagina. Il sito è pubblico: non lasciare gli operatori di prova attivi su un sito con dati veri.</p>
              <label className="scelta"><input type="checkbox" name="conferma" required />
                {ciSonoDati ? "Ho capito che si mescoleranno con i dati esistenti, caricali" : "Carica i dati di esempio"}</label>
            </ModuloAzione>
          </section>
        ) : (
          <section className="pannello pannello-stretto">
            <h2>Cancella i dati di esempio</h2>
            <p>I dati di esempio sono caricati. La cancellazione toglie:</p>
            {daTogliere && <Elenco c={daTogliere} />}
            <p className="sotto">Vengono tolti anche i documenti che nel frattempo sono stati registrati nei servizi di esempio, con il loro storico. Restano gli amministratori e tutto ciò che non viene dall&apos;esempio; uffici, servizi e richiedenti di esempio usati da dati veri restano anche loro. Non si può annullare.</p>
            <ModuloAzione azione={cancellaEsempio} pulsante="Cancella i dati di esempio" pulsanteClasse="pericolo">
              <label className="scelta"><input type="checkbox" name="conferma" required />Ho capito, cancella i dati di esempio</label>
            </ModuloAzione>
          </section>
        )}
      </div>
    </>
  );
}
