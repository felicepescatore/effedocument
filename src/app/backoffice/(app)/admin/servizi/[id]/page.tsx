import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { sql } from "@/lib/db";
import { richiediRuolo } from "@/lib/sessione";
import { RUOLO } from "@/lib/dominio";
import { Testata } from "@/components/Pagina";
import { ModuloAzione } from "@/components/ModuloAzione";
import { salvaServizio } from "../../azioni";

export const metadata: Metadata = { title: "Servizio" };

type S = { id: number; nome: string; id_padre: number | null; id_ufficio: number | null; workflow: number; abilitato: boolean };

export default async function Servizio({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tipologia?: string; padre?: string }> }) {
  await richiediRuolo(RUOLO.AMMINISTRATORE);
  const { id } = await params;
  const sp = await searchParams;
  const nuovo = id === "nuovo";
  const [s] = nuovo
    ? [{ id: 0, nome: "", id_padre: sp.tipologia ? null : Number(sp.padre) || -1, id_ufficio: null, workflow: 0, abilitato: true } as S]
    : await sql<S[]>`select id, nome, id_padre, id_ufficio, workflow, abilitato from servizi where id = ${Number(id) || 0}`;
  if (!s) notFound();
  const [tipologie, uffici] = await Promise.all([
    sql<{ id: number; nome: string }[]>`select id, nome from servizi where id_padre is null and id <> ${s.id} order by nome`,
    sql<{ id: number; nome: string }[]>`select id, nome from uffici order by nome`,
  ]);
  const tipologia = s.id_padre === null;
  return (
    <>
      <Testata titolo={nuovo ? (tipologia ? "Nuova tipologia" : "Nuovo servizio") : `Modifica ${s.nome}`} />
      <div className="contenuto">
        <section className="pannello pannello-stretto">
          <ModuloAzione azione={salvaServizio} pulsante="Salva" annulla="/backoffice/admin/servizi">
            {!nuovo && <input type="hidden" name="id" value={s.id} />}
            <div className="campo"><label htmlFor="nome">Nome</label><input id="nome" name="nome" type="text" maxLength={80} defaultValue={s.nome} required /></div>
            {tipologia ? (
              <>
                <input type="hidden" name="padre" value="" />
                <div className="campo">
                  <span className="etichetta">Workflow dei servizi di questa tipologia</span>
                  <label className="scelta"><input type="radio" name="workflow" value="0" defaultChecked={s.workflow === 0} />Semplice: il responsabile valida, il collaboratore chiude</label>
                  <label className="scelta"><input type="radio" name="workflow" value="1" defaultChecked={s.workflow === 1} />Avanzato: dopo la validazione autorizza il supervisore</label>
                </div>
              </>
            ) : (
              <div className="campo">
                <label htmlFor="padre">Tipologia</label>
                <select id="padre" name="padre" defaultValue={s.id_padre && s.id_padre > 0 ? s.id_padre : ""} required>
                  <option value="" disabled>Scegli</option>
                  {tipologie.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}
                </select>
              </div>
            )}
            <div className="campo">
              <label htmlFor="ufficio">Ufficio</label>
              <select id="ufficio" name="ufficio" defaultValue={s.id_ufficio ?? ""}>
                <option value="">Nessuno</option>
                {uffici.map((u) => <option key={u.id} value={u.id}>{u.nome}</option>)}
              </select>
              <span className="aiuto">L&apos;ufficio a cui arrivano i documenti del servizio.</span>
            </div>
            <label className="scelta"><input type="checkbox" name="abilitato" defaultChecked={s.abilitato} />Attivo</label>
          </ModuloAzione>
        </section>
      </div>
    </>
  );
}
