import Link from "next/link";
import { Icona } from "./icone";
import { esci } from "@/lib/esci";
import { DASHBOARD } from "@/lib/percorsi";

/** Sempre a portata: tornare alla propria dashboard e uscire. */
export function BarraSessione({ dashboard = true, scura }: { dashboard?: boolean; scura?: boolean }) {
  return (
    <div className={`barra-sessione${scura ? " scura" : ""}`}>
      {dashboard && <Link href={DASHBOARD}><Icona nome="casa" className="ico-sm" />La mia dashboard</Link>}
      <form action={esci}><button type="submit"><Icona nome="esci" className="ico-sm" />Esci</button></form>
    </div>
  );
}
