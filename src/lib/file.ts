import "server-only";
import { mkdir, writeFile, readFile, readdir, stat, unlink } from "node:fs/promises";
import path from "node:path";
import { put, get, list, del } from "@vercel/blob";
import { MAX_ALLEGATO } from "./dominio";

const CARTELLA = path.join(process.cwd(), "uploads");
const VIETATE = new Set(["php","php3","php4","php5","php7","php8","phtml","pht","phps","phar","inc","cgi","pl","py","sh","asp","aspx","jsp","htaccess","htm","html","shtml","svg","js","xhtml","exe","bat"]);

/** Nome sicuro: niente percorsi, solo caratteri semplici, estensioni eseguibili rese innocue. */
export function nomeFileSicuro(nome: string): string {
  let n = path.basename(nome.replace(/\\/g, "/")).normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
  n = n.replace(/[^A-Za-z0-9._-]+/g, "_").replace(/^\.+/, "");
  const p = n.lastIndexOf(".");
  if (p === -1) return n || "file";
  const base = n.slice(0, p).replace(/\./g, "_") || "file";
  const est = n.slice(p + 1).toLowerCase();
  if (!est || VIETATE.has(est)) return `${base}_${est}.txt`;
  return `${base}.${est}`;
}

export type EsitoAllegato = { nome: string } | { errore: string } | null;

/**
 * Salva l'allegato di un modulo. Restituisce null se non e' stato scelto nessun file.
 * Su Vercel usa Vercel Blob privato (BLOB_STORE_ID o BLOB_READ_WRITE_TOKEN); in locale la cartella ./uploads.
 * Nel database si salva solo il nome: il file si apre da /allegati/<nome>.
 */
export async function salvaAllegato(file: FormDataEntryValue | null, prefisso: string): Promise<EsitoAllegato> {
  if (!file || typeof file === "string" || file.size === 0) return null;
  if (file.size > MAX_ALLEGATO) return { errore: "L'allegato supera i 3 MB." };
  const nome = nomeFileSicuro(`${prefisso}_${file.name}`);
  const dati = Buffer.from(await file.arrayBuffer());
  try {
    if (usaBlob()) {
      await put(`allegati/${nome}`, dati, { access: "private", addRandomSuffix: false, allowOverwrite: true, contentType: file.type || undefined });
    } else {
      await mkdir(CARTELLA, { recursive: true });
      await writeFile(path.join(CARTELLA, nome), dati);
    }
    return { nome };
  } catch {
    return { errore: "Non e' stato possibile salvare l'allegato." };
  }
}

function usaBlob() { return Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID); }

/** Legge un allegato: da Vercel Blob in produzione, dalla cartella ./uploads in locale. */
export async function leggiAllegato(nome: string): Promise<{ corpo: ReadableStream<Uint8Array> | Buffer; tipo: string } | null> {
  const sicuro = path.basename(nome);
  if (usaBlob()) {
    try {
      const r = await get(`allegati/${sicuro}`, { access: "private" });
      if (!r || r.statusCode !== 200) return null;
      return { corpo: r.stream, tipo: r.blob.contentType || "application/octet-stream" };
    } catch { return null; }
  }
  try { return { corpo: await readFile(path.join(CARTELLA, sicuro)), tipo: tipoDaEstensione(sicuro) }; } catch { return null; }
}

function tipoDaEstensione(n: string) {
  const e = n.slice(n.lastIndexOf(".") + 1).toLowerCase();
  return ({ pdf: "application/pdf", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", txt: "text/plain; charset=utf-8",
    doc: "application/msword", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", zip: "application/zip",
    xls: "application/vnd.ms-excel", xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", odt: "application/vnd.oasis.opendocument.text" } as Record<string, string>)[e] ?? "application/octet-stream";
}

/**
 * Cancella gli allegati che nessun documento, assegnazione o risposta usa piu'.
 * Tocca solo i file caricati da almeno un'ora, per non togliere quelli di un invio in corso.
 * Restituisce quanti ne ha cancellati.
 */
export async function cancellaAllegatiOrfani(usati: Set<string>, oreMinime = 1): Promise<number> {
  const limite = Date.now() - oreMinime * 3600_000;
  let cancellati = 0;
  if (usaBlob()) {
    let cursor: string | undefined;
    do {
      const pagina = await list({ prefix: "allegati/", cursor, limit: 1000 });
      const via = pagina.blobs.filter((b) => !usati.has(b.pathname.slice("allegati/".length)) && b.uploadedAt.getTime() < limite).map((b) => b.url);
      if (via.length) { await del(via); cancellati += via.length; }
      cursor = pagina.hasMore ? pagina.cursor : undefined;
    } while (cursor);
    return cancellati;
  }
  let nomi: string[] = [];
  try { nomi = await readdir(CARTELLA); } catch { return 0; }
  for (const n of nomi) {
    if (usati.has(n)) continue;
    const f = path.join(CARTELLA, n);
    try { if ((await stat(f)).mtimeMs < limite) { await unlink(f); cancellati++; } } catch { /* gia' tolto */ }
  }
  return cancellati;
}
