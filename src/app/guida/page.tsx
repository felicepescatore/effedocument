import { permanentRedirect } from "next/navigation";

/** La Guida utente ora sta dentro lo sportello. */
export default function Guida() {
  permanentRedirect("/sportello/guida");
}
