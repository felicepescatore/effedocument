import Image from "next/image";

export function Piede() {
  return (
    <footer className="piede">
      <span>eFFe Document 2.0.0, software libero con licenza GPL</span>
      <a href="https://github.com/felicepescatore/effedocument" title="Il progetto su GitHub">
        <Image src="/img/logofp.png" alt="FP" width={46} height={46} />
      </a>
    </footer>
  );
}
