import { operatoreCorrente } from "@/lib/sessione";
import { leggiAllegato } from "@/lib/file";
import { sql } from "@/lib/db";
import { puoVedere } from "@/lib/dati";

/**
 * Un allegato si apre solo se l'operatore collegato puo' vedere il documento a cui appartiene
 * (allegato del documento, di un passaggio dello storico o della risposta).
 */
export async function GET(_req: Request, ctx: { params: Promise<{ nome: string }> }) {
  const op = await operatoreCorrente();
  if (!op) return new Response("Accesso riservato agli operatori.", { status: 401 });
  const nome = decodeURIComponent((await ctx.params).nome);
  if (!nome || nome.length > 300 || nome.includes("/") || nome.includes("\\")) return new Response("Allegato non trovato.", { status: 404 });
  const documenti = await sql<{ id: number }[]>`
    select id from documenti where allegato = ${nome}
    union select id_documento from assegnazioni where allegato = ${nome}
    union select id_documento from risposte where allegato = ${nome}`;
  let permesso = false;
  for (const d of documenti) if (await puoVedere(op, d.id)) { permesso = true; break; }
  if (!permesso) return new Response("Allegato non trovato.", { status: 404 });
  const f = await leggiAllegato(nome);
  if (!f) return new Response("Allegato non trovato.", { status: 404 });
  const inLinea = /^(application\/pdf|image\/(png|jpeg|gif)|text\/plain)/.test(f.tipo);
  return new Response(f.corpo as BodyInit, {
    headers: {
      "Content-Type": f.tipo,
      "Content-Disposition": `${inLinea ? "inline" : "attachment"}; filename="${nome.replace(/["\r\n]/g, "")}"`,
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "Cache-Control": "private, no-store",
    },
  });
}
