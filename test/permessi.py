# Prova nel browser i permessi: documenti e allegati non visibili, limite degli invii dallo sportello.
# Serve un database con i dati di esempio e il server avviato: EFFE_URL=http://localhost:3000 DATABASE_URL=... python3 test/permessi.py
import asyncio, os, re, subprocess
from playwright.async_api import async_playwright
B = os.environ.get("EFFE_URL", "http://localhost:3000"); DB = os.environ["DATABASE_URL"]
leggi = lambda q: subprocess.run(["psql", "-tA", DB, "-c", q], capture_output=True, text=True).stdout.strip()
async def entra(b, u):
    pg = await (await b.new_context()).new_page()
    await pg.goto(B + "/backoffice/accesso"); await pg.fill("#login", u); await pg.fill("#password", u); await pg.click("button[type=submit]"); await pg.wait_for_load_state("networkidle")
    return pg
async def main():
    open("/tmp/effe-permessi.pdf", "wb").write(b"%PDF-1.4\n%prova\n")
    async with async_playwright() as p:
        b = await p.chromium.launch()
        # un documento con allegato nel servizio "Certificati", che il collaboratore non vede
        s = await (await b.new_context()).new_page()
        await s.goto(B + "/sportello/invia"); await s.click("a.servizio:has-text('Certificati')"); await s.wait_for_selector("#nome")
        await s.fill("#nome", "Ugo"); await s.fill("#cognome", "Neri"); await s.fill("#email", "ugo.neri@example.com"); await s.fill("#oggetto", "Richiesta di certificato per la prova dei permessi")
        await s.set_input_files("#allegato", "/tmp/effe-permessi.pdf"); await s.click("main button[type=submit]"); await s.wait_for_url(re.compile("ricevuta"))
        doc = leggi("select id from documenti where oggetto like '%prova dei permessi' order by id desc limit 1")
        all_ = leggi(f"select allegato from documenti where id = {doc}")
        coll = await entra(b, "collaboratore")
        for pagina in ["", "/stato", "/servizio", "/assegnatario", "/risposta"]:
            r = await coll.goto(f"{B}/backoffice/documenti/{doc}{pagina}"); assert r.status == 404, (pagina, r.status)
        print("OK il collaboratore non vede il documento di un altro servizio, nemmeno dalle pagine di lavoro")
        r = await coll.request.get(f"{B}/allegati/{all_}"); assert r.status == 404, r.status; print("OK e non ne apre l'allegato")
        for u in ["report", "supervisore"]:
            q = await entra(b, u); r = await q.request.get(f"{B}/allegati/{all_}"); assert r.status == 404, (u, r.status)
        print("OK report e supervisore non aprono allegati di documenti che non vedono")
        pr = await entra(b, "protocollo"); r = await pr.request.get(f"{B}/allegati/{all_}"); assert r.status == 200 and "sandbox" in r.headers.get("content-security-policy", ""); print("OK il protocollatore lo apre, in una pagina isolata")
        # limite degli invii: 10 ogni 15 minuti dallo stesso indirizzo (il primo invio sopra conta)
        for i in range(10):
            await s.goto(B + "/sportello/invia"); await s.click("a.servizio:has-text('Certificati')"); await s.wait_for_selector("#nome")
            await s.fill("#nome", "Ugo"); await s.fill("#cognome", "Neri"); await s.fill("#email", "ugo.neri@example.com"); await s.fill("#oggetto", f"Invio ripetuto numero {i} per la prova del limite")
            await s.click("main button[type=submit]")
            await s.wait_for_selector(".messaggio-errore, .prot-grande")
        assert await s.locator(".messaggio-errore:has-text('molte richieste')").count() == 1; print("OK all'undicesimo invio in un quarto d'ora lo sportello si ferma")
        await b.close()
asyncio.run(main())
