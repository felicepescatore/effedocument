import { operatoreCorrente } from "@/lib/sessione";
import { leggiAllegato } from "@/lib/file";

/** Gli allegati si aprono solo da operatori collegati (nella versione PHP erano in una cartella pubblica). */
export async function GET(_req: Request, ctx: { params: Promise<{ nome: string }> }) {
  if (!(await operatoreCorrente())) return new Response("Accesso riservato agli operatori.", { status: 401 });
  const { nome } = await ctx.params;
  const f = await leggiAllegato(decodeURIComponent(nome));
  if (!f) return new Response("Allegato non trovato.", { status: 404 });
  const inLinea = /^(application\/pdf|image\/(png|jpeg|gif)|text\/plain)/.test(f.tipo);
  return new Response(f.corpo as BodyInit, {
    headers: {
      "Content-Type": f.tipo,
      "Content-Disposition": `${inLinea ? "inline" : "attachment"}; filename="${nome.replace(/"/g, "")}"`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}
