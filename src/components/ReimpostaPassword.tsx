"use client";
import { useActionState, useState } from "react";
import { Icona } from "./icone";

type Esito = { errore?: string; ok?: string; password?: string };

/** Genera una password temporanea e la mostra una volta sola, da comunicare all'operatore. */
export function ReimpostaPassword({ azione, id, login }: { azione: (p: Esito, f: FormData) => Promise<Esito>; id: number; login: string }) {
  const [stato, invia, inCorso] = useActionState<Esito, FormData>(azione, {});
  const [copiata, setCopiata] = useState(false);
  return (
    <form action={invia} className="reimposta">
      <input type="hidden" name="id" value={id} />
      {stato.errore && <p className="messaggio messaggio-errore" role="alert"><Icona nome="avviso" />{stato.errore}</p>}
      {stato.password ? (
        <div className="password-temporanea" role="status">
          <p><strong>Nuova password temporanea di {login}</strong></p>
          <p className="password-valore"><code>{stato.password}</code>
            <button type="button" className="secondario piccolo-btn" onClick={() => { navigator.clipboard?.writeText(stato.password!).then(() => setCopiata(true)).catch(() => {}); }}>
              <Icona nome="ok" className="ico-sm" />{copiata ? "Copiata" : "Copia"}</button></p>
          <p className="sotto">Comunicala a {login} di persona o per telefono: qui non la vedrai più. Le sue sessioni aperte sono state chiuse e al prossimo accesso dovrà sceglierne una nuova.</p>
        </div>
      ) : (
        <>
          <p className="sotto">Se {login} ha dimenticato la password, generane una temporanea: le sue sessioni aperte si chiudono e al prossimo accesso dovrà sceglierne una sua.</p>
          <button type="submit" className="secondario" disabled={inCorso}><Icona nome="chiave" />{inCorso ? "Attendere..." : "Genera password temporanea"}</button>
        </>
      )}
    </form>
  );
}
