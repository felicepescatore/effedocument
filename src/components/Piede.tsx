import Image from "next/image";

export function Piede() {
  return (
    <footer className="piede">
      <span>eFFe Document - Versione 2.0.0 - Copyright © 2010-2026 <a href="http://www.felicepescatore.it" target="_blank" rel="noopener">felicepescatore.it</a></span>
      <a href="https://github.com/felicepescatore/effedocument" title="Il progetto su GitHub">
        <Image src="/img/logofp.png" alt="FP" width={46} height={46} />
      </a>
    </footer>
  );
}
