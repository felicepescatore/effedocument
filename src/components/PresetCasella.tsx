"use client";

const PROVIDER: [string, string, number, boolean][] = [
  ["Aruba", "smtps.aruba.it", 465, true],
  ["Google Workspace / Gmail", "smtp.gmail.com", 587, false],
  ["Microsoft 365 / Outlook", "smtp.office365.com", 587, false],
];

/** Pulsanti che compilano server, porta e TLS dei provider piu' comuni. */
export function PresetCasella() {
  const compila = (e: React.MouseEvent<HTMLButtonElement>, host: string, porta: number, tls: boolean) => {
    const f = e.currentTarget.form;
    if (!f) return;
    (f.elements.namedItem("smtp_host") as HTMLInputElement).value = host;
    (f.elements.namedItem("smtp_porta") as HTMLInputElement).value = String(porta);
    (f.elements.namedItem("smtp_tls") as HTMLInputElement).checked = tls;
    (f.elements.namedItem("smtp_utente") as HTMLInputElement).focus();
  };
  return (
    <div className="preset-casella">
      {PROVIDER.map(([nome, host, porta, tls]) => (
        <button key={nome} type="button" className="secondario" onClick={(e) => compila(e, host, porta, tls)}>Usa i dati di {nome}</button>
      ))}
      <span className="sotto">Compilano server, porta e TLS: restano da scrivere utente, password e mittente.</span>
    </div>
  );
}
