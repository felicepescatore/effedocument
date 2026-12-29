import { Icona } from "./icone";
import { RUOLI } from "@/lib/dominio";

/** Sotto il logo: chi e' collegato, con il ruolo tra parentesi quadre. */
export function UtenteBadge({ login, ruolo, chiaro }: { login: string; ruolo: number; chiaro?: boolean }) {
  return (
    <span className={`utente-badge${chiaro ? " chiaro" : ""}`} title="Utente collegato">
      <Icona nome="persona" className="ico-sm" />
      <span>{login}</span> <span className="ruolo-badge">[{RUOLI[ruolo]}]</span>
    </span>
  );
}
