"use client";
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

/**
 * Quando la sessione scade per inattivita', porta alla pagina di accesso senza aspettare il prossimo clic.
 * Chiede al server quanto manca (senza prolungarla) e ricontrolla allo scadere.
 */
export function ScadenzaSessione() {
  const percorso = usePathname();
  const router = useRouter();
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let fermo = false;
    const controlla = async () => {
      try {
        const r = await fetch("/api/sessione", { cache: "no-store" });
        const { secondi } = (await r.json()) as { secondi: number };
        if (fermo) return;
        if (secondi === 0) { router.replace("/backoffice/accesso?scaduta=1"); return; }
        timer = setTimeout(controlla, Math.max(5, secondi < 0 ? 30 : secondi + 1) * 1000);
      } catch {
        if (!fermo) timer = setTimeout(controlla, 30_000);
      }
    };
    controlla();
    // anche un invio di modulo (le azioni sul server prolungano la sessione) fa ricontrollare
    const dopoInvio = () => { clearTimeout(timer); timer = setTimeout(controlla, 2000); };
    document.addEventListener("submit", dopoInvio);
    return () => { fermo = true; clearTimeout(timer); document.removeEventListener("submit", dopoInvio); };
  }, [percorso, router]);
  return null;
}
