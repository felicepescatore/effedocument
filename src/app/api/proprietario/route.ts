import { databaseConfigurato, preparaTabelle, sql } from "@/lib/db";
import { impostaCookie } from "@/lib/sessione";
import { indirizzoRete } from "@/lib/rete";
import { Negato, NonValido, TroppiTentativi, entraComeProprietario, preparaCodice, recuperoAbilitato } from "@/lib/proprietario";

const risposta = (stato: number, corpo: object) =>
  Response.json(corpo, { status: stato, headers: { "Cache-Control": "private, no-store" } });

/**
 * POST {}                                   prepara il codice (non lo restituisce)
 * POST { codice, nome, cognome, login, password }   crea l'amministratore ed entra
 */
export async function POST(req: Request) {
  // solo richieste partite dalle pagine del sito
  const origine = req.headers.get("origin"), host = req.headers.get("host");
  let stessoSito = false;
  try { stessoSito = !!origine && !!host && new URL(origine).host === host; } catch {}
  if (!stessoSito) return risposta(403, { errore: "Richiesta non permessa." });
  if (!databaseConfigurato) return risposta(503, { errore: "Il database non è ancora collegato." });

  let corpo: Record<string, unknown>;
  try { corpo = (await req.json()) ?? {}; } catch { return risposta(400, { errore: "Richiesta non valida." }); }
  const da = await indirizzoRete();
  try {
    await preparaTabelle();
    // con utenti gia' presenti il recupero si apre solo se chi gestisce il sito lo abilita (EFFE_RECUPERO=1)
    const [{ ci_sono }] = await sql<{ ci_sono: boolean }[]>`select exists (select 1 from operatori) as ci_sono`;
    if (ci_sono && !recuperoAbilitato()) return risposta(403, { errore: "Richiesta non permessa." });
    if (corpo.codice === undefined) {
      await preparaCodice(sql, da);
      return risposta(200, { ok: true });
    }
    const segreto = await entraComeProprietario(sql, corpo.codice, { nome: corpo.nome, cognome: corpo.cognome, login: corpo.login, password: corpo.password }, da);
    await impostaCookie(segreto);
    return risposta(200, { ok: true });
  } catch (e) {
    if (e instanceof Negato) return risposta(401, { errore: "I dati non sono corretti." });
    if (e instanceof TroppiTentativi) return risposta(429, { errore: "Troppi tentativi: riprova tra un quarto d'ora." });
    if (e instanceof NonValido) {
      const cosa = e.message;
      return risposta(400, { errore: cosa === "password" ? "La password deve avere almeno 12 caratteri." : cosa === "nome utente" ? "Il nome utente deve avere da 3 a 40 caratteri tra lettere minuscole, numeri e . _ - @" : `Scrivi il ${cosa}.` });
    }
    return risposta(503, { errore: "Il database non risponde: riprova tra poco." });
  }
}
