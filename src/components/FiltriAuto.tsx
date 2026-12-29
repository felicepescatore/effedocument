"use client";
/** Modulo di filtri che si applica da solo quando cambia una scelta. */
export function FiltriAuto({ children, className = "filtri" }: { children: React.ReactNode; className?: string }) {
  return (
    <form className={className} method="get" onChange={(e) => (e.currentTarget as HTMLFormElement).requestSubmit()}>
      {children}
    </form>
  );
}
