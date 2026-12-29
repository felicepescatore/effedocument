import { redirect } from "next/navigation";
import { DASHBOARD } from "@/lib/percorsi";

/** La panoramica dell'amministrazione ora e' la dashboard. */
export default function Panoramica() {
  redirect(DASHBOARD);
}
