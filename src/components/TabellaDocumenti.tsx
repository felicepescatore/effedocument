import Link from "next/link";
import { Icona, Protocollo } from "./icone";
import type { RigaDocumento } from "@/lib/dati";
import type { Operatore } from "@/lib/sessione";
import { PRIORITA, STATI, STATO, dataIt, maiuscola, protocolloCompleto, puoAvanzare, puoCambiareAssegnatario, puoCambiareServizio, puoRispondere, vedeOperatore, RUOLO } from "@/lib/dominio";

export function TabellaDocumenti({ righe, op, sigla, vuoto = "Nessun documento da mostrare con questi filtri." }: { righe: RigaDocumento[]; op: Operatore; sigla: string; vuoto?: string }) {
  const conOperatore = vedeOperatore(op.ruolo);
  const conRisposta = op.ruolo !== RUOLO.PROTOCOLLATORE;
  return (
    <div className="scroll-tabella" tabIndex={0} role="region" aria-label="Tabella, scorrevole in orizzontale">
      <table className="dati">
        <thead>
          <tr>
            <th>Protocollo</th><th>Data</th><th>Pratica</th><th>Stato</th><th>Priorità</th>
            {conOperatore && <th>Operatore</th>}
            <th>Allegato</th><th><span className="nascosto">Azioni</span></th>
          </tr>
        </thead>
        <tbody>
          {righe.length === 0 && <tr><td className="vuoto" colSpan={conOperatore ? 8 : 7}>{vuoto}</td></tr>}
          {righe.map((d) => {
            const prot = protocolloCompleto(sigla, d.protocollo);
            const chiuso = d.stato === STATO.EVASO;
            return (
              <tr key={d.id} className={chiuso ? "chiuso" : `prio-${d.priorita}`}>
                <td><Protocollo numero={prot} tipo={d.protocollo_tipo} /></td>
                <td>{dataIt(d.data)}</td>
                <td className="a-capo">
                  <strong>{d.servizio}</strong>
                  <span className="sotto">{d.tipologia ?? "nessuna tipologia"}
                    {puoCambiareServizio(op, d) && <Link className="cambia" href={`/backoffice/documenti/${d.id}/servizio`}>Cambia</Link>}
                  </span>
                </td>
                <td>
                  <span className="stato">{maiuscola(STATI[d.stato])}</span>
                  {puoAvanzare(op, d.workflow, d.stato, d.id_assegnatario) && <Link className="cambia" href={`/backoffice/documenti/${d.id}/stato`}>Avanza</Link>}
                  <span className="sotto">dal {dataIt(d.data_stato)}</span>
                </td>
                <td><span className={`prio prio-b-${d.priorita}`}>{maiuscola(PRIORITA[d.priorita])}</span></td>
                {conOperatore && (
                  <td>{d.assegnatario ?? <span className="sotto">da assegnare</span>}
                    {puoCambiareAssegnatario(op, d) && <Link className="cambia" href={`/backoffice/documenti/${d.id}/assegnatario`}>Cambia</Link>}
                  </td>
                )}
                <td>{d.allegato
                  ? <a className="allegato" href={`/allegati/${encodeURIComponent(d.allegato)}`} title={d.allegato}><Icona nome="graffetta" /><span className="nascosto">Apri l&apos;allegato {d.allegato}</span></a>
                  : <span className="sotto">nessuno</span>}</td>
                <td>
                  <span className="azioni-riga">
                    <Link className="azione-ico" href={`/backoffice/documenti/${d.id}`} title="Dettagli"><Icona nome="occhio" titolo="Dettagli" /></Link>
                    <a className="azione-ico" href={`/barcode/${d.protocollo}`} target="_blank" title="Codice a barre"><Icona nome="codice-barre" titolo="Codice a barre" /></a>
                    {conRisposta && (puoRispondere(op, d)
                      ? <Link className="azione-ico" href={`/backoffice/documenti/${d.id}/risposta`} title="Rispondi"><Icona nome="busta" titolo="Rispondi" /></Link>
                      : <span className="non-disponibile" title="La risposta si invia quando il documento è validato"><Icona nome="busta" /></span>)}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
