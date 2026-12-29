import { Icona } from "./icone";

/** Intestazione di una pagina del back office, con le eventuali azioni. */
export function Testata({ titolo, azioni }: { titolo: string; azioni?: React.ReactNode }) {
  return (
    <>
      <header className="topbar"><h1>{titolo}</h1></header>
      {azioni && <div className="barra-azioni">{azioni}</div>}
    </>
  );
}

export function Messaggio({ tipo = "ok", children }: { tipo?: "ok" | "errore" | "info"; children: React.ReactNode }) {
  return (
    <div className={`messaggio messaggio-${tipo}`} role={tipo === "errore" ? "alert" : "status"}>
      <Icona nome={tipo === "ok" ? "ok" : tipo === "errore" ? "avviso" : "info"} />
      <div>{children}</div>
    </div>
  );
}
