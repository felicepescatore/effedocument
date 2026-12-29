"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Icona } from "./icone";
import type { Voce } from "@/lib/menu";
import { UtenteBadge } from "./UtenteBadge";
import { DASHBOARD } from "@/lib/percorsi";

export function Sidebar({ voci, nome, ruolo, login, idRuolo, esci }: { voci: Voce[]; nome: string; ruolo: string; login: string; idRuolo: number; esci: () => Promise<void> }) {
  const percorso = usePathname();
  const [aperta, setAperta] = useState(false);
  // la voce attiva e' quella col prefisso piu' lungo che corrisponde al percorso
  const attiva = voci.filter((v) => percorso === v.href || (v.href !== DASHBOARD && percorso.startsWith(v.href + "/"))).sort((a, b) => b.href.length - a.href.length)[0]?.href;
  return (
    <aside className={`sidebar${aperta ? " aperta" : ""}`}>
      <div className="sidebar-testa">
        <Link className="brand" href={DASHBOARD} title="La mia dashboard"><span className="brand-mark" aria-hidden="true" />eFFe Document</Link>
        <Link className="home-sito" href="/sportello" title="Sportello pubblico"><Icona nome="edificio" titolo="Sportello pubblico" /></Link>
        <button type="button" className="nav-toggle" aria-controls="menu-principale" aria-expanded={aperta} onClick={() => setAperta(!aperta)}>
          <Icona nome={aperta ? "chiudi" : "menu"} titolo={aperta ? "Chiudi il menu" : "Apri il menu"} />
        </button>
      </div>
      <div className="sidebar-utente"><UtenteBadge login={login} ruolo={idRuolo} /></div>
      <nav className="nav" id="menu-principale" aria-label="Menu principale">
        <ul>
          {voci.map((v) => (
            <li key={v.href}>
              <Link href={v.href} aria-current={v.href === attiva ? "page" : undefined} onClick={() => setAperta(false)}>
                <Icona nome={v.icona} />{v.etichetta}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="utente">
        <div className="utente-chi">
          <span className="utente-iniziale" aria-hidden="true">{nome.slice(0, 1)}</span>
          <span><span className="utente-nome">{nome}</span><span className="utente-ruolo">{ruolo}</span></span>
        </div>
        <div className="utente-azioni">
          <Link href="/backoffice/password"><Icona nome="chiave" className="ico-sm" />Password</Link>
          <Link href="/guida"><Icona nome="libro" className="ico-sm" />Guida</Link>
          <form action={esci}><button type="submit"><Icona nome="esci" className="ico-sm" />Esci</button></form>
        </div>
      </div>
    </aside>
  );
}
