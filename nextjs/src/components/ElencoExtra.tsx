import Link from "next/link";
import { dataIt } from "@/lib/dominio";
import type { Extra } from "@/lib/extra";

export function ElencoExtra({ titolo, voci, vuoto }: { titolo: string; voci: Extra[]; vuoto: string }) {
  return (
    <section className="elenco">
      <h2>{titolo}</h2>
      {voci.length === 0 ? <p className="vuoto">{vuoto}</p> : (
        <ul>{voci.map((e) => <li key={e.id}><Link href={`/sportello/leggi/${e.id}`}>{e.titolo}</Link><small>{dataIt(e.data)}</small></li>)}</ul>
      )}
    </section>
  );
}
