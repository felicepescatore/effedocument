# Prova nel browser il caricamento e la cancellazione dei dati di esempio.
# Serve un database con il solo amministratore indicato e il server avviato:
#   EFFE_URL=http://localhost:3000 DATABASE_URL=postgres://... EFFE_ADMIN=utente EFFE_ADMIN_PASSWORD=... python3 test/dati-esempio.py
import asyncio, os, re, subprocess
from playwright.async_api import async_playwright
B = os.environ.get("EFFE_URL", "http://localhost:3000"); DB = os.environ["DATABASE_URL"]
leggi = lambda q: subprocess.run(["psql", "-tA", DB, "-c", q], capture_output=True, text=True).stdout.strip()
conta = lambda: leggi("select (select count(*) from documenti)||' doc, '||(select count(*) from operatori)||' op, '||(select count(*) from servizi)||' serv, '||(select count(*) from uffici)||' uff, '||(select count(*) from utenti)||' ut, '||(select count(*) from extra)||' extra'")
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await (await b.new_context(viewport={"width": 1280, "height": 900})).new_page()
        await pg.goto(B + "/backoffice/accesso"); await pg.fill("#login", os.environ["EFFE_ADMIN"]); await pg.fill("#password", os.environ["EFFE_ADMIN_PASSWORD"]); await pg.click("button[type=submit]")
        await pg.wait_for_url(re.compile(r"/backoffice/?$"))
        menu = await pg.locator(".nav a").all_inner_texts(); assert menu[-1].strip() == "Dati di esempio" and menu[-2].strip() == "Configurazione", menu; print("OK voce di menu dopo Configurazione")
        sub = lambda testo: pg.click(f".contenuto button[type=submit]:has-text('{testo}')")
        async def conferma_e(testo):
            f = pg.locator(f"form:has(button:has-text('{testo}'))"); await f.locator("input[name=conferma]").check(); await f.locator("button[type=submit]").click()
        await pg.goto(B + "/backoffice/admin/esempio")
        assert await pg.locator("text=Il database contiene già dei dati").count() == 0; print("OK database vuoto: nessun avviso")
        await conferma_e("Carica i dati di esempio"); await pg.wait_for_url(re.compile("caricati=")); print("OK caricati:", conta())
        await pg.screenshot(path=os.environ.get("EFFE_SCREEN", "/tmp/esempio-caricati.png"), full_page=True)
        # dati veri: un ufficio e un servizio nuovi, una richiesta nel servizio vero e una in un servizio di esempio
        await pg.goto(B + "/backoffice/admin/uffici/nuovo"); await pg.fill("#nome", "Segreteria"); await sub("Salva"); await pg.wait_for_url(re.compile("fatto"))
        await pg.goto(B + "/backoffice/admin/servizi/nuovo?tipologia=1"); await pg.fill("#nome", "Affari generali"); await sub("Salva"); await pg.wait_for_url(re.compile("fatto"))
        await pg.goto(B + "/backoffice/admin/servizi/nuovo"); await pg.fill("#nome", "Contratti"); await pg.select_option("#padre", label="Affari generali"); await pg.select_option("#ufficio", label="Segreteria"); await sub("Salva"); await pg.wait_for_url(re.compile("fatto"))
        q = await (await b.new_context()).new_page()
        for servizio, email in [("Contratti", "vero@cliente.example.com"), ("Rimborso TARI", "prova@cliente.example.com")]:
            await q.goto(B + "/sportello/invia"); await q.click(f"a.servizio:has-text('{servizio}')"); await q.wait_for_selector("#nome")
            await q.fill("#nome", "Ada"); await q.fill("#cognome", "Verdi"); await q.fill("#email", email); await q.fill("#oggetto", "Richiesta di prova per la cancellazione")
            await q.click("main button[type=submit]"); await q.wait_for_url(re.compile("ricevuta"))
        print("OK aggiunti dati veri:", conta())
        await pg.goto(B + "/backoffice/admin/esempio"); t = await pg.locator(".contenuto").inner_text()
        assert "Cancella i dati di esempio" in t and "10 documenti" in t, t; print("OK anteprima della cancellazione: 10 documenti (9 di esempio + 1 nel servizio di esempio)")
        await conferma_e("Cancella i dati di esempio"); await pg.wait_for_url(re.compile("cancellati=")); print("OK cancellati:", conta())
        assert leggi("select string_agg(nome, ',' order by nome) from servizi") == "Affari generali,Contratti"
        assert leggi("select string_agg(nome, ',') from uffici") == "Segreteria"
        assert leggi("select count(*) from documenti") == "1" and leggi("select count(*) from operatori where ruolo = 0") == "1"
        assert leggi("select count(*) from dati_esempio") == "0"; print("OK restano solo amministratore e dati veri")
        await pg.reload(); assert await pg.locator("text=Il database contiene già dei dati").count() == 1; print("OK con dati esistenti compare l'avviso:", (await pg.locator(".messaggio-errore").inner_text()).replace("\n", " ")[:160])
        await conferma_e("Carica i dati di esempio"); await pg.wait_for_url(re.compile("caricati="))
        leggi("delete from dati_esempio")  # come un caricamento fatto con la versione precedente
        await pg.goto(B + "/backoffice/admin/esempio"); await conferma_e("Cancella i dati di esempio"); await pg.wait_for_url(re.compile("cancellati="))
        assert leggi("select count(*) from servizi") == "2" and leggi("select count(*) from operatori") == "1"; print("OK riconosciuti anche senza segni (caricamenti precedenti):", conta())
        await pg.goto(B + "/backoffice/admin"); await pg.click(".utente-azioni a:has-text('Guida')"); await pg.wait_for_url(re.compile("/guida"))
        assert len(pg.context.pages) == 1; print("OK la guida si apre nella stessa finestra")
        await b.close()
asyncio.run(main())
