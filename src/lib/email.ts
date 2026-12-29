import "server-only";
import nodemailer from "nodemailer";
import { leggiAllegato } from "./file";

export function emailConfigurata() { return Boolean(process.env.SMTP_HOST); }

export async function inviaEmail(m: { a: string; cc?: string; mittente?: string; oggetto: string; testo: string; allegato?: string }) {
  const porta = Number(process.env.SMTP_PORT ?? 587);
  const trasporto = nodemailer.createTransport({
    host: process.env.SMTP_HOST, port: porta, secure: porta === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD } : undefined,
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
    from: process.env.EMAIL_MITTENTE || m.mittente, to: m.a, cc: m.cc, subject: m.oggetto, text: m.testo, html, attachments: allegati, priority: "high",
  });
}

function escape(s: string) { return s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!); }
