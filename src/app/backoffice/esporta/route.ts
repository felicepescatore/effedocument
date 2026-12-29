import ExcelJS from "exceljs";
import { PDFDocument, StandardFonts, rgb, type PDFFont } from "pdf-lib";
import { operatoreCorrente } from "@/lib/sessione";
import { RUOLO } from "@/lib/dominio";
import { generaReport, TIPI_REPORT, type Report } from "@/lib/report";
import { leggiFiltriReport } from "@/lib/filtriReport";

/** Esportazione del report in Excel o PDF (report2xls.php e dompdf nella versione PHP). */
export async function GET(req: Request) {
  const op = await operatoreCorrente();
  if (!op || op.ruolo !== RUOLO.REPORT) return new Response("Accesso riservato.", { status: 401 });
  const url = new URL(req.url);
  const f = leggiFiltriReport(Object.fromEntries(url.searchParams));
  if (!f || TIPI_REPORT[f.gruppo]?.[f.tipo] === undefined) return new Response("Report non valido.", { status: 400 });
  const r = await generaReport(f);
  const nome = `report-${r.titolo.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${new Date().toISOString().slice(0, 10)}`;
  if (url.searchParams.get("formato") === "xlsx") {
    return new Response(new Uint8Array(await excel(r)), { headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Content-Disposition": `attachment; filename="${nome}.xlsx"` } });
  }
  return new Response(new Uint8Array(await pdf(r)), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${nome}.pdf"` } });
}

async function excel(r: Report) {
  const wb = new ExcelJS.Workbook();
  wb.creator = "eFFe Document";
  const ws = wb.addWorksheet("Report");
  ws.addRow([r.titolo]).font = { bold: true, size: 14 };
  ws.addRow([`${r.filtri}, generato il ${r.generato}`]).font = { italic: true, color: { argb: "FF5A6270" } };
  for (const s of r.sezioni) {
    ws.addRow([]);
    if (s.titolo) ws.addRow([s.titolo]).font = { bold: true };
    const h = ws.addRow(s.colonne);
    h.font = { bold: true };
    h.eachCell((c) => { c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF6F7F8" } }; c.border = { bottom: { style: "thin", color: { argb: "FFD5D9DE" } } }; });
    for (const riga of s.righe) ws.addRow(riga);
    if (s.totale) { const t = ws.addRow(s.totale); t.font = { bold: true }; t.eachCell((c) => { c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFAF3DD" } }; }); }
  }
  ws.columns.forEach((c, i) => { c.width = i === 0 ? 34 : 16; });
  return wb.xlsx.writeBuffer();
}

// testo compatibile con i caratteri standard del PDF (WinAnsi)
const pulito = (s: string) => s.replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-").replace(/[^\x20-\x7E\xA0-\xFF]/g, "");

async function pdf(r: Report) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const largo = r.sezioni.some((s) => s.colonne.length > 7);
  const [W, H] = largo ? [842, 595] : [595, 842];
  const M = 36;
  let page = doc.addPage([W, H]);
  let y = H - M;
  const nuova = () => { page = doc.addPage([W, H]); y = H - M; };
  const testo = (t: string, x: number, yy: number, f: PDFFont, size: number, colore = rgb(0.125, 0.125, 0.125), max?: number) => {
    let s = pulito(t);
    if (max) while (s.length > 1 && f.widthOfTextAtSize(s, size) > max) s = s.slice(0, -2) + "…";
    page.drawText(s, { x, y: yy, size, font: f, color: colore });
  };
  page.drawRectangle({ x: M, y: y - 14, width: 22, height: 14, color: rgb(0.788, 0.635, 0.165) });
  testo("eFFe Document", M + 30, y - 11, bold, 11);
  y -= 40;
  testo(r.titolo, M, y, bold, 16); y -= 18;
  testo(`${r.filtri}, generato il ${r.generato}`, M, y, font, 9, rgb(0.35, 0.38, 0.44)); y -= 22;

  for (const s of r.sezioni) {
    const n = s.colonne.length;
    const prima = Math.min(170, (W - 2 * M) * 0.3);
    const col = n > 1 ? (W - 2 * M - prima) / (n - 1) : W - 2 * M;
    const xs = (i: number) => (i === 0 ? M : M + prima + (i - 1) * col);
    const larg = (i: number) => (i === 0 ? prima : col) - 6;
    const size = n > 8 ? 7 : 8.5;
    const riga = (v: (string | number)[], f: PDFFont, fondo?: ReturnType<typeof rgb>) => {
      if (y < M + 20) nuova();
      if (fondo) page.drawRectangle({ x: M, y: y - 4, width: W - 2 * M, height: size + 8, color: fondo });
      v.forEach((c, i) => testo(String(c), xs(i) + 3, y, i === 0 ? bold : f, size, undefined, larg(i)));
      y -= size + 8;
    };
    if (y < M + 60) nuova();
    if (s.titolo) { testo(s.titolo, M, y, bold, 11); y -= 16; }
    riga(s.colonne, bold, rgb(0.965, 0.969, 0.973));
    if (s.righe.length === 0) riga(["Nessun documento."], font);
    for (const v of s.righe) riga(v, font);
    if (s.totale) riga(s.totale, bold, rgb(0.98, 0.953, 0.867));
    y -= 14;
  }
  return doc.save();
}
