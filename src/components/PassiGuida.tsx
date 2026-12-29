const PASSI = ["Scegli il servizio", "Compila la richiesta", "Ricevi il protocollo"];

export function PassiGuida({ attivo }: { attivo: 1 | 2 | 3 }) {
  return (
    <ol className="passi-guida" aria-label="Passi della richiesta">
      {PASSI.map((t, i) => {
        const n = i + 1;
        return (
          <li key={t} className={n < attivo ? "fatto" : n === attivo ? "attivo" : ""} aria-current={n === attivo ? "step" : undefined}>
            <span className="n">{n}</span><span className="t">{t}</span>
          </li>
        );
      })}
    </ol>
  );
}
