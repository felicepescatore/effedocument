/** Modulo dei filtri: si applicano con il pulsante, cosi' muoversi tra le scelte con la tastiera non ricarica la pagina. */
export function FiltriAuto({ children, className = "filtri" }: { children: React.ReactNode; className?: string }) {
  return (
    <form className={className} method="get">
      {children}
      <button type="submit" className="piccolo-btn">Applica</button>
    </form>
  );
}
