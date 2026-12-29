import "server-only";
import nodemailer from "nodemailer";
import { sql } from "./db";
import { leggiAllegato } from "./file";

export type Casella = { host: string; porta: number; tls: boolean; utente: string; password: string; mittente: string; origine: "pagina" | "variabili" | "nessuna" };

/**
 * La casella da cui partono le email: quella impostata in Configurazione o, se li' manca il server,
 * quella delle variabili d'ambiente SMTP_*.
 */
export async function casellaInvio(): Promise<Casella> {
  let c: { smtp_host: string; smtp_porta: number; smtp_tls: boolean; smtp_utente: string; smtp_password: string; email_mittente: string } | undefined;
  try {
    [c] = await sql`select smtp_host, smtp_porta, smtp_tls, smtp_utente, smtp_password, email_mittente from configurazione where id = 1`;
  } catch { /* database non pronto */ }
  if (c?.smtp_host) return { host: c.smtp_host, porta: c.smtp_porta, tls: c.smtp_tls, utente: c.smtp_utente, password: c.smtp_password, mittente: c.email_mittente, origine: "pagina" };
  if (process.env.SMTP_HOST) {
    const porta = Number(process.env.SMTP_PORT ?? 587);
    return { host: process.env.SMTP_HOST, porta, tls: porta === 465, utente: process.env.SMTP_USER ?? "", password: process.env.SMTP_PASSWORD ?? "",
      mittente: process.env.EMAIL_MITTENTE || c?.email_mittente || "", origine: "variabili" };
  }
  return { host: "", porta: 587, tls: false, utente: "", password: "", mittente: c?.email_mittente ?? "", origine: "nessuna" };
}

export async function emailConfigurata() { return (await casellaInvio()).origine !== "nessuna"; }

export async function inviaEmail(m: { a: string; cc?: string; oggetto: string; testo: string; allegato?: string }, casella?: Casella) {
  const c = casella ?? await casellaInvio();
  if (c.origine === "nessuna") throw new Error("casella di invio non configurata");
  const trasporto = nodemailer.createTransport({
    host: c.host, port: c.porta, secure: c.tls, connectionTimeout: 15_000, greetingTimeout: 15_000,
    auth: c.utente ? { user: c.utente, pass: c.password } : undefined,
  });
  const allegati = [];
  if (m.allegato) {
    const f = await leggiAllegato(m.allegato);
    if (f) {
      const corpo = Buffer.isBuffer(f.corpo) ? f.corpo : Buffer.from(await new Response(f.corpo).arrayBuffer());
      allegati.push({ filename: m.allegato, content: corpo, contentType: f.tipo });
    }
  }
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5">${escape(m.testo).replace(/\n/g, "<br>")}</div>`;
  await trasporto.sendMail({
    from: c.mittente || c.utente, to: m.a, cc: m.cc, subject: m.oggetto, text: m.testo, html, attachments: allegati, priority: "high",
  });
}

function escape(s: string) { return s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!); }
