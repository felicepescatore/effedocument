"use client";
export function Stampa() {
  return <button type="button" className="stampa" onClick={() => window.print()}>Stampa l&apos;etichetta</button>;
}
