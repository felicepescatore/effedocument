import "server-only";
import { headers } from "next/headers";

/** Indirizzo di rete di chi chiama, dall'intestazione scritta dalla piattaforma (su Vercel x-real-ip, che chi chiama non puo' falsare). */
export async function indirizzoRete(): Promise<string> {
  const h = await headers();
  return h.get("x-real-ip")?.trim() || "locale";
}
