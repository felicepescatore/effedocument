"use client";
import { useState } from "react";

/** Gruppo e tipo di report: i tipi disponibili dipendono dal gruppo. */
export function SceltaReport({ gruppi, tipi, gruppo, tipo }: { gruppi: string[]; tipi: string[][]; gruppo: number; tipo: number }) {
  const [g, setG] = useState(gruppo);
  const [t, setT] = useState(tipi[gruppo]?.[tipo] !== undefined ? tipo : 0);
  return (
    <div className="campi-2">
      <div className="campo"><label htmlFor="gruppo">Documenti</label>
        <select id="gruppo" name="gruppo" value={g} onChange={(e) => { setG(Number(e.target.value)); setT(0); }}>
          {gruppi.map((x, i) => <option key={x} value={i}>{x}</option>)}
        </select></div>
      <div className="campo"><label htmlFor="tipo">Report</label>
        <select id="tipo" name="tipo" value={t} onChange={(e) => setT(Number(e.target.value))}>
          {tipi[g].map((x, i) => <option key={x} value={i}>{x}</option>)}
        </select></div>
    </div>
  );
}
