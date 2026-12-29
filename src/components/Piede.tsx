import Image from "next/image";

/** Piè di pagina di tutte le pagine: logo FP e, accanto, nome, versione e copyright fino all'anno in corso. */
export function Piede() {
  const anno = new Intl.DateTimeFormat("it-IT", { year: "numeric", timeZone: "Europe/Rome" }).format(new Date());
  return (
    <footer className="piede">
      <a href="http://www.felicepescatore.it" target="_blank" rel="noopener" title="ing. Felice Pescatore">
        <Image src="/img/logofp.png" width={102} height={58} alt="ing. Felice Pescatore" />
      </a>
      <span>eFFe Document - Versione 2.0.0 - Copyright © <span className="senza-a-capo">2010-{anno}</span>{" "}
        <a href="http://www.felicepescatore.it" target="_blank" rel="noopener">felicepescatore.it</a></span>
    </footer>
  );
}
