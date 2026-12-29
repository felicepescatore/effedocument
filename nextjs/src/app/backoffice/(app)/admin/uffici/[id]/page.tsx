import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { sql } from "@/lib/db";
import { richiediRuolo } from "@/lib/sessione";
import { RUOLO } from "@/lib/dominio";
import { Testata } from "@/components/Pagina";
import { ModuloAzione } from "@/components/ModuloAzione";
import { salvaUfficio } from "../../azioni";

export const metadata: Metadata = { title: "Ufficio" };

export default async function Ufficio({ params }: { params: Promise<{ id: string }> }) {
  await richiediRuolo(RUOLO.AMMINISTRATORE);
  const { id } = await params;
  const nuovo = id === "nuovo";
  const [u] = nuovo ? [{ id: 0, nome: "", descrizione: "", abilitato: true }] : await sql<{ id: number; nome: string; descrizione: string; abilitato: boolean }[]>`select * from uffici where id = ${Number(id) || 0}`;
  if (!u) notFound();
  return (
    <>
      <Testata titolo={nuovo ? "Nuovo ufficio" : `Modifica ${u.nome}`} />
      <div className="contenuto">
        <section className="pannello pannello-stretto">
          <ModuloAzione azione={salvaUfficio} pulsante="Salva" annulla="/backoffice/admin/uffici">
            {!nuovo && <input type="hidden" name="id" value={u.id} />}
            <div className="campo"><label htmlFor="nome">Nome</label><input id="nome" name="nome" type="text" maxLength={40} defaultValue={u.nome} required /></div>
            <div className="campo"><label htmlFor="descrizione">Descrizione</label><input id="descrizione" name="descrizione" type="text" maxLength={120} defaultValue={u.descrizione} /><span className="aiuto">Ad esempio l&apos;indirizzo o il piano.</span></div>
            <label className="scelta"><input type="checkbox" name="abilitato" defaultChecked={u.abilitato} />Attivo</label>
          </ModuloAzione>
        </section>
      </div>
    </>
  );
}
