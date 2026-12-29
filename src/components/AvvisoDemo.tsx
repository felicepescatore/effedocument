import Link from "next/link";
import { after, connection } from "next/server";
import { ORA_RIPRISTINO, demoAttiva, ripristinoSeServe } from "@/lib/demo";

/** Striscia in cima a ogni pagina quando il sito e' in modalita' demo; intanto controlla il ripristino notturno. */
export async function AvvisoDemo() {
  await connection(); // si decide a ogni richiesta, mai alla compilazione
  if (!(await demoAttiva())) return null;
  after(ripristinoSeServe);
  return (
    <div className="avviso-demo" role="note">
      <p><strong>Sito dimostrativo.</strong> Provalo liberamente: ogni notte alle {ORA_RIPRISTINO} i dati tornano quelli di esempio.</p>
      <Link href="/backoffice/accesso">Entra come operatore di prova</Link>
    </div>
  );
}
