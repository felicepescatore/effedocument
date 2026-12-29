import ExcelJS from "exceljs";
import { operatoreCorrente } from "@/lib/sessione";
import { RUOLO } from "@/lib/dominio";
import { generaReport, type Report } from "@/lib/report";
import { leggiFiltriReport } from "@/lib/filtriReport";

/** Scarica il report in Excel. */
export async function GET(req: Request) {
  const op = await operatoreCorrente();
  if (!op || (op.ruolo !== RUOLO.AMMINISTRATORE && op.ruolo !== RUOLO.SUPERVISORE)) return new Response("Accesso riservato.", { status: 401 });
  const url = new URL(req.url);
  const f = leggiFiltriReport(Object.fromEntries(url.searchParams));
  if (!f) return new Response("Report non valido.", { status: 400 });
  const r = await generaReport(f);
  const nome = `report-${r.titolo.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-")}-${new Date().toISOString().slice(0, 10)}`;
  return new Response(new Uint8Array(await excel(r)), {
    headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Content-Disposition": `attachment; filename="${nome}.xlsx"`, "Cache-Control": "private, no-store" },
  });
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
