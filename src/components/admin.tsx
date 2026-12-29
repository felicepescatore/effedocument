import Link from "next/link";
import { Icona } from "./icone";
import { abilita, eliminaExtra } from "@/app/backoffice/(app)/admin/azioni";

/** Pulsante a icona che attiva o disattiva una riga. */
export function Interruttore({ tabella, id, attivo, percorso }: { tabella: "uffici" | "servizi" | "operatori" | "extra"; id: number; attivo: boolean; percorso: string }) {
  const titolo = attivo ? "Disattiva" : "Attiva";
  return (
    <form action={abilita.bind(null, tabella, id, percorso)}>
      <button type="submit" className="azione-ico" title={titolo}><Icona nome="interruttore" titolo={titolo} /></button>
    </form>
  );
}

export function Elimina({ id, percorso }: { id: number; percorso: string }) {
  return (
    <form action={eliminaExtra.bind(null, id, percorso)}>
      <button type="submit" className="azione-ico" title="Elimina"><Icona nome="cestino" titolo="Elimina" /></button>
    </form>
  );
}

export function Modifica({ href }: { href: string }) {
  return <Link className="azione-ico" href={href} title="Modifica"><Icona nome="matita" titolo="Modifica" /></Link>;
}

export function Attivo({ si }: { si: boolean }) {
  return si ? <span className="etichetta-si">Attivo</span> : <span className="etichetta-no">Disattivato</span>;
}
