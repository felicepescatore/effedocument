export type VoceIndice = [string, string, [string, string][]];

/** Indice laterale e testo di una guida. */
export function TestoGuida({ titolo, sommario, indice, html, dentroArea, variante = "area" }: { titolo: string; sommario: string; indice: VoceIndice[]; html: string; dentroArea?: boolean; variante?: "area" | "sportello" }) {
  const Testo = dentroArea ? "div" : "main";
  return (
    <div className={`guida-corpo${dentroArea ? ` guida-in-${variante}` : ""}`}>
      <nav className="guida-indice" aria-label="Indice della guida">
        <div className="guida-indice-titolo">In questa guida</div>
        <ol>
          {indice.map(([id, t, sub]) => (
            <li key={id}><a href={`#${id}`}>{t}</a>{sub.length > 0 && <ol>{sub.map(([i, s]) => <li key={i}><a href={`#${i}`}>{s}</a></li>)}</ol>}</li>
          ))}
        </ol>
      </nav>
      <Testo className="guida-testo" {...(dentroArea ? {} : { id: "contenuto" })}>
        <h1>{titolo}</h1>
        <p className="guida-sommario">{sommario}</p>
        <div dangerouslySetInnerHTML={{ __html: html }} />
      </Testo>
    </div>
  );
}
