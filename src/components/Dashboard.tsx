import Link from "next/link";
import { esci } from "@/lib/esci";
import { Icona, Protocollo, type NomeIcona } from "./icone";
import { databaseConfigurato, sql } from "@/lib/db";
import { paginaIniziale, type Operatore } from "@/lib/sessione";
import { nomeOperatore, nomeOrganizzazione, numeriOperatore, praticheAperte, type Configurazione, type RigaDocumento } from "@/lib/dati";
import { PRIORITA, RUOLI, RUOLO, STATI, dataIt, maiuscola, protocolloCompleto, puoAvanzare } from "@/lib/dominio";

/** Legge i dati senza mai far fallire la pagina. */
async function sicuro<T>(f: () => Promise<T>, vuoto: T): Promise<T> {
  if (!databaseConfigurato) return vuoto;
  try { return await f(); } catch { return vuoto; }
}

/* ---------------- operatori collegati ---------------- */
type Riquadro = { valore: number | string; etichetta: string; href?: string; accento?: boolean };

export async function Dashboard({ op, conf, variante, children }: { op: Operatore; conf: Configurazione | null; variante: "home" | "area"; children?: React.ReactNode }) {
  const sigla = conf?.ente_sigla ?? "";
  const nome = op.nome || nomeOperatore(op) || op.login;
  const ora = new Date().toLocaleString("it-IT", { hour: "numeric", hour12: false, timeZone: "Europe/Rome" });
  const saluto = Number(ora) < 13 ? "Buongiorno" : Number(ora) < 18 ? "Buon pomeriggio" : "Buonasera";

  let riquadri: Riquadro[] = [];
  let corpo: React.ReactNode = null;
  let azioni: [string, string, NomeIcona][] = [];

  if ([RUOLO.RESPONSABILE, RUOLO.COLLABORATORE, RUOLO.PROTOCOLLATORE, RUOLO.SUPERVISORE].includes(op.ruolo as 1 | 2 | 3 | 5)) {
    const [aperte, numeri] = await Promise.all([sicuro(() => praticheAperte(op), [] as RigaDocumento[]), sicuro(() => numeriOperatore(op), { evase: 0, oggi: 0, mie_evase: 0 })]);
    const mie = aperte.filter((d) => d.id_assegnatario === op.id);
    const daFare = aperte.filter((d) => puoAvanzare(op, d.workflow, d.stato, d.id_assegnatario));
    const urgenti = aperte.filter((d) => d.priorita >= 2);
    if (op.ruolo === RUOLO.PROTOCOLLATORE) {
      const daAssegnare = aperte.filter((d) => d.stato === 0);
      riquadri = [
        { valore: numeri.oggi, etichetta: "protocollati oggi", href: "/backoffice/documenti" },
        { valore: aperte.length, etichetta: "pratiche aperte", href: "/backoffice/documenti" },
        { valore: daAssegnare.length, etichetta: "da assegnare: servizio senza responsabile", href: "/backoffice/documenti", accento: daAssegnare.length > 0 },
        { valore: urgenti.length, etichetta: "urgenti o critiche", href: "/backoffice/documenti?priorita=3", accento: urgenti.length > 0 },
      ];
      azioni = [["/backoffice/protocollo/ingresso", "Protocolla in ingresso", "entrata"], ["/backoffice/protocollo/uscita", "Protocolla in uscita", "uscita"], ["/backoffice/documenti", "Tutti i documenti", "vassoio"]];
      corpo = <ElencoPratiche titolo="Le pratiche aperte più urgenti" righe={aperte.slice(0, 8)} op={op} sigla={sigla} vuoto="Nessuna pratica aperta." />;
    } else {
      riquadri = [
        { valore: mie.length, etichetta: "pratiche in carico a te", href: "/backoffice/documenti" },
        { valore: daFare.length, etichetta: "aspettano una tua azione", href: "/backoffice/documenti", accento: daFare.length > 0 },
        { valore: urgenti.filter((d) => d.id_assegnatario === op.id).length, etichetta: "delle tue sono urgenti o critiche", href: "/backoffice/documenti", accento: urgenti.some((d) => d.id_assegnatario === op.id) },
        { valore: numeri.mie_evase, etichetta: "chiuse con il tuo contributo negli ultimi 30 giorni" },
      ];
      azioni = [["/backoffice/documenti", "Documenti", "vassoio"]];
      if (op.ruolo === RUOLO.SUPERVISORE) azioni.push(["/backoffice/report", "Report", "grafico"]);
      corpo = (
        <>
          <ElencoPratiche titolo="Aspettano una tua azione" righe={daFare.slice(0, 8)} op={op} sigla={sigla} vuoto="Niente da fare per ora: nessuna pratica aspetta un tuo passaggio." />
          {op.ruolo === RUOLO.RESPONSABILE && <ElencoPratiche titolo="Pratiche dei tuoi servizi in mano ai collaboratori" righe={aperte.filter((d) => d.id_assegnatario !== op.id).slice(0, 6)} op={op} sigla={sigla} vuoto="Nessuna pratica in lavorazione presso i collaboratori." />}
        </>
      );
    }
  } else if (op.ruolo === RUOLO.AMMINISTRATORE) {
    const [r] = await sicuro(async () => [...await sql<{ aperte: number; evase: number; operatori: number; servizi: number; senza_resp: string[] | null; tipologie: number }[]>`
      select (select count(*)::int from documenti d where (select stato from assegnazioni a where a.id_documento = d.id order by a.id desc limit 1) <> 6) aperte,
             (select count(*)::int from documenti d where (select stato from assegnazioni a where a.id_documento = d.id order by a.id desc limit 1) = 6) evase,
             (select count(*)::int from operatori where abilitato) operatori,
             (select count(*)::int from servizi where abilitato and id_padre is not null) servizi,
             (select count(*)::int from servizi where id_padre is null) tipologie,
             (select array_agg(s.nome order by s.nome) from servizi s where s.abilitato and s.id_padre is not null and not exists (
               select 1 from servizi_operatori so join operatori o on o.id = so.id_operatore where so.id_servizio = s.id and o.ruolo = 1 and o.abilitato)) senza_resp`], []);
    riquadri = r ? [
      { valore: r.aperte, etichetta: "pratiche aperte", href: "/backoffice/report?report=3&stato=2" }, { valore: r.evase, etichetta: "pratiche evase", href: "/backoffice/report?report=3&stato=1" },
      { valore: r.operatori, etichetta: "operatori attivi", href: "/backoffice/admin/operatori" }, { valore: r.servizi, etichetta: "servizi attivi", href: "/backoffice/admin/servizi" },
    ] : [];
    const consigli: [string, string][] = [];
    if (!nomeOrganizzazione(conf)) consigli.push(["/backoffice/admin/configurazione", "Imposta nome e sigla della tua organizzazione: compaiono sullo sportello e nei numeri di protocollo."]);
    if (r && r.tipologie === 0) consigli.push(["/backoffice/admin/servizi", "Crea le tipologie e i servizi a cui si rivolgono le richieste, oppure carica i dati di esempio per provare."]);
    if (r?.senza_resp?.length) consigli.push(["/backoffice/admin/servizi", `Questi servizi non hanno un responsabile, quindi i loro documenti restano da assegnare: ${r.senza_resp.join(", ")}.`]);
    azioni = [["/backoffice/admin/operatori/nuovo", "Nuovo operatore", "tesserino"], ["/backoffice/admin/servizi", "Servizi", "strati"], ["/backoffice/report", "Report", "grafico"]];
    corpo = (
      <section className="pannello">
        <h2>Da sistemare</h2>
        {consigli.length === 0 ? <p className="vuoto">Tutto in ordine: configurazione completa e ogni servizio ha un responsabile.</p>
          : <ul className="consigli">{consigli.map(([h, t]) => <li key={t}><Icona nome="avviso" /><Link href={h}>{t}</Link></li>)}</ul>}
      </section>
    );
  }

  const pulsanti = azioni.map(([h, t, i], k) => (
    <Link key={h} className={`bottone ${k === 0 ? "primario" : variante === "home" ? "lancio-secondario" : "secondario"}`} href={h}><Icona nome={i} />{t}</Link>
  ));
  const contenuto = (
    <>
      {riquadri.length > 0 && (
        <div className="riquadri">
          {riquadri.map((q) => {
            const dentro = <><strong>{q.valore}</strong><span>{q.etichetta}</span>{q.href && <Icona nome="freccia-destra" className="riquadro-vai" />}</>;
            return q.href ? <Link key={q.etichetta} href={q.href} className={`riquadro${q.accento ? " accento" : ""}`}>{dentro}</Link>
              : <div key={q.etichetta} className={`riquadro${q.accento ? " accento" : ""}`}>{dentro}</div>;
          })}
        </div>
      )}
      {corpo}
    </>
  );
  if (variante === "area") {
    return (
      <>
        <header className="topbar"><h1>{saluto}, {nome}.</h1></header>
        <div className="barra-azioni">{pulsanti}</div>
        <div className="contenuto">{contenuto}{children}</div>
      </>
    );
  }
  return (
    <>
      <section className="lancio-hero compatto">
        <div className="lancio-in">
          <p className="lancio-marchio"><span className="brand-mark" aria-hidden="true" />eFFe Document <span>{RUOLI[op.ruolo]}</span></p>
          <h1>{saluto}, {nome}.</h1>
          <div className="lancio-azioni">
            <Link className="bottone primario" href={paginaIniziale(op.ruolo)}><Icona nome="casa" />La mia dashboard</Link>
            {azioni.slice(0, 2).map(([h, t, i]) => <Link key={h} className="bottone lancio-secondario" href={h}><Icona nome={i} />{t}</Link>)}
            <Link className="bottone lancio-secondario" href="/guida"><Icona nome="libro" />Guida</Link>
            <form action={esci}><button type="submit" className="bottone lancio-secondario"><Icona nome="esci" />Esci</button></form>
          </div>
        </div>
      </section>
      <section className="lancio-in fascia">
        {contenuto}
        <AreaSportello />
      </section>
    </>
  );
}

function ElencoPratiche({ titolo, righe, op, sigla, vuoto }: { titolo: string; righe: RigaDocumento[]; op: Operatore; sigla: string; vuoto: string }) {
  return (
    <section className="pannello">
      <h2>{titolo}</h2>
      {righe.length === 0 ? <p className="vuoto">{vuoto}</p> : (
        <ul className="pratiche">
          {righe.map((d) => (
            <li key={d.id} className={`prio-${d.priorita}`}>
              <Link href={`/backoffice/documenti/${d.id}`}>
                <Protocollo numero={protocolloCompleto(sigla, d.protocollo, d.data)} tipo={d.protocollo_tipo} />
                <span className="pratica-testo"><strong>{d.oggetto}</strong>
                  <span className="sotto">{d.servizio}, {STATI[d.stato]} dal {dataIt(d.data_stato)}{d.assegnatario && d.id_assegnatario !== op.id ? `, in mano a ${d.assegnatario}` : ""}</span></span>
                <span className={`prio prio-b-${d.priorita}`}>{maiuscola(PRIORITA[d.priorita])}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

type NumeriSportello = { servizi: number; settimana: number; avvisi: number; faq: number };

/** Lo sportello pubblico visto da chi ci lavora: che cosa offre e quanto viene usato. */
async function AreaSportello() {
  const [[n], avvisi] = await Promise.all([
    sicuro(async () => [...await sql<NumeriSportello[]>`
      select (select count(*)::int from servizi s join servizi t on t.id = s.id_padre where s.abilitato and t.abilitato) servizi,
             (select count(*)::int from documenti where protocollo_tipo = 0 and modalita_ricezione = 0 and data >= current_date - 6) settimana,
             (select count(*)::int from extra where tipo = 0 and abilitato) avvisi,
             (select count(*)::int from extra where tipo = 1 and abilitato) faq`], [] as NumeriSportello[]),
    sicuro(async () => [...await sql<{ id: number; titolo: string; data: string }[]>`select id, titolo, data from extra where tipo = 0 and abilitato order by data desc, id desc limit 3`], [] as { id: number; titolo: string; data: string }[]),
  ]);
  if (!n) return null;
  const riquadri: [number, string, string][] = [
    [n.servizi, n.servizi === 1 ? "servizio a cui rivolgersi" : "servizi a cui rivolgersi", "/sportello/invia"],
    [n.settimana, n.settimana === 1 ? "richiesta arrivata dal sito negli ultimi 7 giorni" : "richieste arrivate dal sito negli ultimi 7 giorni", "/sportello"],
    [n.avvisi, n.avvisi === 1 ? "avviso pubblicato" : "avvisi pubblicati", "/sportello/avvisi"],
    [n.faq, n.faq === 1 ? "domanda frequente" : "domande frequenti", "/sportello/faq"],
  ];
  return (
    <section className="pannello area-sportello">
      <div className="area-sportello-testa">
        <div>
          <h2>Sportello pubblico</h2>
          <p className="sotto">Qui chi è esterno invia richieste e documenti e riceve subito il numero di protocollo; legge anche avvisi e domande frequenti.</p>
        </div>
        <div className="area-sportello-azioni">
          <Link className="bottone" href="/sportello"><Icona nome="casa" />Apri lo sportello</Link>
          <Link className="bottone secondario" href="/sportello/invia"><Icona nome="documento-piu" />Invia un documento</Link>
        </div>
      </div>
      <div className="riquadri">
        {riquadri.map(([v, t, h]) => <Link key={t} href={h} className="riquadro"><strong>{v}</strong><span>{t}</span><Icona nome="freccia-destra" className="riquadro-vai" /></Link>)}
      </div>
      {avvisi.length > 0 && (
        <div className="area-sportello-avvisi">
          <h3>Ultimi avvisi</h3>
          <ul>{avvisi.map((a) => <li key={a.id}><Link href="/sportello/avvisi">{a.titolo}</Link> <span className="sotto">{dataIt(a.data)}</span></li>)}</ul>
        </div>
      )}
    </section>
  );
}
