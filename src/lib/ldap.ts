import "server-only";
import type { Configurazione } from "./dati";

/**
 * Verifica le credenziali su un server LDAP (come l'opzione LDAP della versione PHP).
 * Il nome utente viene inserito nel DN configurato al posto di {login}, ad esempio
 * "uid={login},ou=people,dc=example,dc=it"; senza segnaposto si usa login@dominio.
 */
export async function verificaLdap(conf: Configurazione, login: string, password: string): Promise<boolean> {
  if (!conf.ldap_server || !password) return false;
  const { Client } = await import("ldapts");
  const client = new Client({ url: conf.ldap_server, timeout: 8000, connectTimeout: 8000 });
  const sicuro = login.replace(/[,=+<>#;\\"*()\0]/g, "");
  const dn = conf.ldap_dn.includes("{login}") ? conf.ldap_dn.replaceAll("{login}", sicuro) : conf.ldap_dn ? `${sicuro}@${conf.ldap_dn}` : sicuro;
  try { await client.bind(dn, password); return true; } catch { return false; } finally { await client.unbind().catch(() => {}); }
}
