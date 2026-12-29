import { cookies } from "next/headers";
import { sql } from "@/lib/db";
import { NOME_COOKIE, operatoreCorrente, operatoreDaCompletare } from "@/lib/sessione";
import { sha } from "@/lib/proprietario";

/** Quanti secondi restano alla sessione. Non la prolunga: serve alla pagina per accorgersi della scadenza. */
export async function GET() {
  const segreto = (await cookies()).get(NOME_COOKIE)?.value;
  let secondi = 0;
  if (segreto && segreto.length <= 100) {
    try {
      const [r] = await sql<{ s: number }[]>`select greatest(0, extract(epoch from scade - now()))::int as s from sessioni where hash = ${sha(segreto)} and scade > now()`;
      secondi = r?.s ?? 0;
    } catch { secondi = -1; } // database non raggiungibile: la pagina riprova
  }
  return Response.json({ secondi }, { headers: { "Cache-Control": "private, no-store" } });
}

/** «Resta collegato»: una richiesta come le altre, che prolunga la sessione se e' ancora valida. */
export async function POST(req: Request) {
  const origine = req.headers.get("origin"), host = req.headers.get("host");
  let stessoSito = false;
  try { stessoSito = !!origine && !!host && new URL(origine).host === host; } catch {}
  if (!stessoSito) return Response.json({ errore: "Richiesta non permessa." }, { status: 403 });
  const valida = (await operatoreCorrente()) ?? (await operatoreDaCompletare());
  return GET().then((r) => (valida ? r : Response.json({ secondi: 0 }, { headers: { "Cache-Control": "private, no-store" } })));
}
