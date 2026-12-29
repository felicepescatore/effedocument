"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icona } from "./icone";
import { UtenteBadge } from "./UtenteBadge";
import { BarraSessione } from "./BarraSessione";
import { DASHBOARD } from "@/lib/percorsi";

export function SiteBar({ utente }: { utente?: { login: string; ruolo: number } | null }) {
  const p = usePathname();
  const attiva = p.startsWith("/sportello/invia") ? "invia" : p.startsWith("/sportello/avvisi") ? "avvisi"
    : p.startsWith("/sportello/faq") || p.startsWith("/sportello/cerca") ? "faq" : p.startsWith("/sportello/guida") ? "guida" : p === "/sportello" ? "sportello" : "";
  const cur = (v: string) => (v === attiva ? "page" as const : undefined);
  return (
    <header className="sitebar">
      {utente && <div className="striscia-sessione"><div className="sitebar-in"><BarraSessione /></div></div>}
      <div className="sitebar-in">
        <span className="brand-blocco">
          <Link className="brand" href={utente ? DASHBOARD : "/"} title={utente ? "La mia dashboard" : "Pagina iniziale"}><span className="brand-mark" aria-hidden="true" />eFFe Document</Link>
          {utente && <UtenteBadge login={utente.login} ruolo={utente.ruolo} chiaro />}
        </span>
        <nav aria-label="Sezioni">
          <Link href="/sportello" aria-current={cur("sportello")}>Sportello</Link>
          <Link href="/sportello/invia" aria-current={cur("invia")}>Invia un documento</Link>
          <Link href="/sportello/faq" aria-current={cur("faq")}>Domande frequenti</Link>
          <Link href="/sportello/avvisi" aria-current={cur("avvisi")}>Avvisi</Link>
          <Link href="/sportello/guida" aria-current={cur("guida")}>Guida</Link>
        </nav>
        <form className="cerca" action="/sportello/cerca" method="get" role="search">
          <label htmlFor="cerca-q" className="nascosto">Cerca nelle domande frequenti</label>
          <input type="search" name="q" id="cerca-q" placeholder="Cerca nelle domande frequenti" />
          <button type="submit" aria-label="Cerca"><Icona nome="cerca" /></button>
        </form>
      </div>
    </header>
  );
}
