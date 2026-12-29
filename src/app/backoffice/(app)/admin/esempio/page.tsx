import type { Metadata } from "next";
import { sql } from "@/lib/db";
import { richiediRuolo } from "@/lib/sessione";
import { RUOLO } from "@/lib/dominio";
import { cancellaDatiEsempio, datiEsempioPresenti } from "@/lib/dati-esempio.mjs";
import { Testata, Messaggio } from "@/components/Pagina";
import { ModuloAzione } from "@/components/ModuloAzione";
import { caricaEsempio, cancellaEsempio, impostaDemo, ripristinaDemoOra, salvaRegistroDemo } from "../azioni";
import { ORA_RIPRISTINO, REGISTRO_DEMO_MAX, REGISTRO_DEMO_MIN, demoAttiva } from "@/lib/demo";

export const metadata: Metadata = { title: "Modalità demo" };

const voci = (c: Record<string, number>) => ([
  [c.documenti, "documenti", "documento"], [c.operatori, "operatori", "operatore"], [c.servizi, "servizi e tipologie", "servizio o tipologia"],
  [c.utenti, "richiedenti", "richiedente"], [c.extra, "avvisi e domande frequenti", "avviso o domanda frequente"],
] as [number, string, string][]).filter(([n]) => n > 0);

function Elenco({ c }: { c: Record<string, number> }) {
  const l = voci(c);
  if (!l.length) return <p className="vuoto">Niente.</p>;
  return <ul className="conteggi">{l.map(([n, molti, uno]) => <li key={molti}><strong>{n}</strong> {n === 1 ? uno : molti}</li>)}</ul>;
}

export default async function DatiEsempio({ searchParams }: { searchParams: Promise<{ caricati?: string; cancellati?: string; demo?: string; ripristinata?: string }> }) {
  await richiediRuolo(RUOLO.AMMINISTRATORE);
  const sp = await searchParams;
  const presenti = await datiEsempioPresenti(sql);
  const demo = await demoAttiva();
  const [{ ultimo, limite, righe }] = await sql<{ ultimo: Date | null; limite: number; righe: number }[]>`
    select c.demo_ripristino ultimo, c.demo_registro limite, (select count(*)::int from registro) righe from configurazione c where c.id = 1`;
  // che cosa c'e' gia' nel database (gli amministratori non contano)
  const [esistenti] = await sql<Record<string, number>[]>`
    select (select count(*)::int from documenti) documenti, (select count(*)::int from operatori where ruolo <> 0) operatori,
           (select count(*)::int from servizi) servizi,
           (select count(*)::int from utenti) utenti, (select count(*)::int from extra) extra`;
  const daTogliere = presenti ? await cancellaDatiEsempio(sql, { prova: true }) : null;
  const ciSonoDati = voci(esistenti).length > 0;

  return (
    <>
      <Testata titolo="Modalità demo" />
      <div className="contenuto">
        {sp.caricati && <Messaggio>Dati di esempio caricati: {Number(sp.caricati)} documenti, 4 operatori, 3 tipologie con 5 servizi, avvisi e domande frequenti. Per provarli esci ed entra per esempio come «responsabile», password «responsabile».</Messaggio>}
        {sp.cancellati && <Messaggio>Dati di esempio cancellati. Gli amministratori e i dati che non venivano dall&apos;esempio sono rimasti.</Messaggio>}

        {sp.demo === "1" && <Messaggio>Modalità demo attiva: i dati di esempio sono stati appena ripristinati.</Messaggio>}
        {sp.demo === "0" && <Messaggio>Modalità demo disattivata. I dati restano come sono: se non ti servono più, cancellali qui sotto.</Messaggio>}
        {sp.ripristinata && <Messaggio>Demo ripristinata: i dati sono tornati quelli di esempio.</Messaggio>}

        <section className="pannello pannello-stretto">
          <h2>Modalità demo</h2>
          {demo ? (
            <>
              <p><strong>Attiva.</strong> Il sito si presenta come dimostrativo e chiunque può entrare con gli operatori di prova.</p>
              <ul className="elenco-punti">
                <li>Ogni notte alle {ORA_RIPRISTINO} i dati di esempio vengono cancellati e ricaricati, insieme a quanto i visitatori vi hanno aggiunto.{ultimo && ` Ultimo ripristino: ${ultimo.toLocaleString("it-IT", { timeZone: "Europe/Rome", dateStyle: "short", timeStyle: "short" })}.`}</li>
                <li>Gli operatori di prova non possono cambiare la propria password.</li>
                <li>Le risposte ai richiedenti non partono per email: vengono solo segnate come inviate.</li>
                <li>Il registro delle operazioni tiene solo le {limite.toLocaleString("it-IT")} più recenti (ora ne contiene {righe.toLocaleString("it-IT")}).</li>
              </ul>
              <div className="azioni-modulo">
                <ModuloAzione azione={ripristinaDemoOra} pulsante="Ripristina adesso" pulsanteClasse="secondario"><span /></ModuloAzione>
                <ModuloAzione azione={impostaDemo} pulsante="Disattiva la modalità demo" pulsanteClasse="secondario"><input type="hidden" name="attiva" value="0" /></ModuloAzione>
              </div>
            </>
          ) : (
            <>
              <p>Trasforma il sito in una demo pubblica: carica i dati di esempio, mostra a tutti come entrare con gli operatori di prova, li ripristina ogni notte alle {ORA_RIPRISTINO}, impedisce di cambiarne la password e non invia email.</p>
              <ModuloAzione azione={impostaDemo} pulsante="Attiva la modalità demo">
                <input type="hidden" name="attiva" value="1" />
                <p className="sotto">Usala solo su un sito che non contiene dati veri: ogni notte tutto ciò che sta nei servizi di esempio viene cancellato. Gli amministratori non vengono toccati e restano gli unici con accesso all&apos;amministrazione.</p>
                <label className="scelta"><input type="checkbox" name="conferma" required />Questo sito non contiene dati veri: attiva la demo</label>
              </ModuloAzione>
            </>
          )}
          <h3 style={{ marginTop: 24 }}>Registro delle operazioni</h3>
          <ModuloAzione azione={salvaRegistroDemo} pulsante="Salva il limite" pulsanteClasse="secondario">
            <p className="sotto">Con la demo attiva il registro tiene solo le operazioni più recenti e cancella le più vecchie: chiunque può usare il sito e il registro crescerebbe senza fine. Senza demo il registro resta completo.</p>
            <div className="campo campo-corto">
              <label htmlFor="demo_registro">Operazioni da tenere</label>
              <input id="demo_registro" name="demo_registro" type="number" min={REGISTRO_DEMO_MIN} max={REGISTRO_DEMO_MAX} step={1} defaultValue={limite} required />
            </div>
          </ModuloAzione>
        </section>

        <section className="pannello pannello-stretto">
          <h2>Che cosa contengono</h2>
          <p>Gli stessi dati della demo: 3 tipologie con 5 servizi (una con workflow avanzato), un operatore per ruolo, 9 documenti in stati diversi con il loro storico, avvisi e domande frequenti. Servono per esplorare il sistema senza inserire tutto a mano.</p>
          <p className="sotto">Gli operatori di prova sono protocollo, responsabile, collaboratore e supervisore, con password uguale al nome utente. Gli amministratori non fanno parte dei dati di esempio e non vengono mai toccati.</p>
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
            <p className="sotto">Vengono tolti anche i documenti che nel frattempo sono stati registrati nei servizi di esempio, con il loro storico. Restano gli amministratori e tutto ciò che non viene dall&apos;esempio; servizi e richiedenti di esempio usati da dati veri restano anche loro. Non si può annullare.</p>
            <ModuloAzione azione={cancellaEsempio} pulsante="Cancella i dati di esempio" pulsanteClasse="pericolo">
              <label className="scelta"><input type="checkbox" name="conferma" required />Ho capito, cancella i dati di esempio</label>
            </ModuloAzione>
          </section>
        )}
      </div>
    </>
  );
}
