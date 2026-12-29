# Prova nel browser la creazione del primo amministratore su un database vuoto e il caricamento dei dati di esempio.
# Uso: EFFE_URL=http://localhost:3000 DATABASE_URL=postgres://... python3 test/primo-amministratore.py
import asyncio, os, re, subprocess
from playwright.async_api import async_playwright
B = os.environ.get("EFFE_URL", "http://localhost:3000"); DB = os.environ["DATABASE_URL"]
leggi = lambda q: subprocess.run(["psql", "-tA", DB, "-c", q], capture_output=True, text=True).stdout.strip()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await (await b.new_context(viewport={"width": 1280, "height": 900})).new_page()
        risposte = []
        pg.on("response", lambda r: risposte.append(r) if "/api/proprietario" in r.url else None)
        await pg.goto(B + "/backoffice/accesso")
        assert "Crea il primo utente" in await pg.locator("h1").inner_text(); print("OK schermata: Crea il primo utente")
        await pg.click("button:has-text('Prepara il codice')"); await pg.wait_for_selector("text=Codice pronto")
        corpo = await risposte[-1].text(); codice = leggi("select codice from public.codice_proprietario")
        assert codice and codice not in corpo and risposte[-1].headers.get("cache-control") == "private, no-store", corpo
        print("OK codice nel database e non nella risposta:", corpo)
        await pg.fill("#codice", "AAAAA-AAAAA-AAAAA-AAAAA"); await pg.fill("#nome", "Felice"); await pg.fill("#cognome", "Pescatore")
        await pg.fill("#login", "felice"); await pg.fill("#password", "una-password-lunga")
        await pg.click("text=Crea ed entra"); await pg.wait_for_selector("text=I dati non sono corretti"); print("OK codice sbagliato: «I dati non sono corretti»")
        await pg.fill("#codice", codice.lower().replace("-", " ")); await pg.click("text=Crea ed entra")
        await pg.wait_for_url(re.compile("/backoffice/admin")); print("OK dentro come amministratore:", pg.url)
        assert leggi("select count(*) from public.codice_proprietario") == "0"; print("OK codice cancellato")
        r = await pg.request.post(B + "/api/proprietario", data="{}", headers={"Content-Type": "application/json", "Origin": "https://altro.example"})
        assert r.status == 403; print("OK richiesta da un altro sito: 403")
        await pg.check("input[name=conferma]"); await pg.click(".contenuto button[type=submit]:has-text('Carica i dati di esempio')")
        await pg.wait_for_selector(".messaggio-ok"); print("OK", await pg.locator(".messaggio-ok").inner_text())
        await pg.reload(); assert "già caricati" in await pg.content(); print("OK pulsante sostituito dall'avviso")
        # recupero: nuovo contesto, password dimenticata
        q = await (await b.new_context()).new_page()
        await q.goto(B + "/backoffice/accesso"); assert await q.locator("text=Sono l'unico amministratore").count() == 1
        await q.click("text=Sono l'unico amministratore"); await q.click("button:has-text('Prepara il codice')"); await q.wait_for_selector("text=Codice pronto")
        await q.fill("#codice", leggi("select codice from public.codice_proprietario")); await q.fill("#nome", "Felice"); await q.fill("#cognome", "Pescatore")
        await q.fill("#login", "felice"); await q.fill("#password", "password-ritrovata"); await q.click("text=Crea ed entra")
        await q.wait_for_url(re.compile("/backoffice/admin"))
        assert leggi("select count(*) from operatori where login='felice'") == "1"; print("OK recupero: stessa utenza, nuova password")
        await pg.goto(B + "/backoffice/admin"); assert "/backoffice/accesso" in pg.url; print("OK la vecchia sessione è stata chiusa")
        await b.close()
asyncio.run(main())
