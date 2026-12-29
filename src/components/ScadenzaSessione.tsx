"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Icona } from "./icone";
import { esci } from "@/lib/esci";

const PREAVVISO = 60; // secondi

/**
 * Scadenza per inattivita': un minuto prima avvisa e offre «Resta collegato»; allo scadere porta
 * alla pagina di accesso. Chiede al server quanto manca senza prolungare la sessione.
 */
export function ScadenzaSessione() {
  const percorso = usePathname();
  const router = useRouter();
  const [restano, setRestano] = useState<number | null>(null); // secondi mostrati nell'avviso
  const resta = useRef<() => void>(() => {});
  const pulsante = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let fermo = false;
    const chiedi = async (metodo: "GET" | "POST") => {
      try {
        const r = await fetch("/api/sessione", { method: metodo, cache: "no-store" });
        return ((await r.json()) as { secondi: number }).secondi;
      } catch { return -1; }
    };
    const pianifica = (secondi: number) => {
      if (fermo) return;
      clearTimeout(timer);
      if (secondi === 0) { router.replace("/backoffice/accesso?scaduta=1"); return; }
      if (secondi < 0) { timer = setTimeout(controlla, 30_000); return; } // server non raggiungibile: riprova
      if (secondi <= PREAVVISO) { setRestano(secondi); timer = setTimeout(controlla, 1000); }
      else { setRestano(null); timer = setTimeout(controlla, (secondi - PREAVVISO) * 1000); }
    };
    const controlla = async () => pianifica(await chiedi("GET"));
    resta.current = async () => pianifica(await chiedi("POST"));
    controlla();
    // un invio di modulo (le azioni sul server prolungano la sessione) fa ricontrollare
    const dopoInvio = () => { clearTimeout(timer); timer = setTimeout(controlla, 2000); };
    document.addEventListener("submit", dopoInvio);
    return () => { fermo = true; clearTimeout(timer); document.removeEventListener("submit", dopoInvio); };
  }, [percorso, router]);

  const visibile = restano !== null;
  useEffect(() => { if (visibile) pulsante.current?.focus(); }, [visibile]);
  if (!visibile) return null;
  return (
    <div className="avviso-scadenza" role="alertdialog" aria-modal="false" aria-labelledby="scadenza-titolo" aria-describedby="scadenza-testo">
      <Icona nome="avviso" />
      <div>
        <p id="scadenza-titolo"><strong>La sessione sta per scadere</strong></p>
        <p id="scadenza-testo">Tra {restano} {restano === 1 ? "secondo" : "secondi"} dovrai accedere di nuovo. Se stai scrivendo, resta collegato per non perdere il testo.</p>
        <div className="avviso-scadenza-azioni">
          <button ref={pulsante} type="button" className="primario" onClick={() => resta.current()}>Resta collegato</button>
          <form action={esci}><button type="submit" className="secondario">Esci</button></form>
        </div>
      </div>
    </div>
  );
}
