# Prova nel browser la creazione del primo amministratore su un database vuoto e il caricamento dei dati di esempio.
# Uso: EFFE_URL=http://localhost:3000 DATABASE_URL=postgres://... python3 test/primo-amministratore.py
# Con il server avviato con EFFE_RECUPERO=1, passa EFFE_RECUPERO=1 anche al test: prova il recupero invece del blocco.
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
        await pg.wait_for_url(re.compile(r"/backoffice/?$")); print("OK dentro come amministratore:", pg.url)
        assert leggi("select count(*) from public.codice_proprietario") == "0"; print("OK codice cancellato")
        r = await pg.request.post(B + "/api/proprietario", data="{}", headers={"Content-Type": "application/json", "Origin": "https://altro.example"})
        assert r.status == 403; print("OK richiesta da un altro sito: 403")
        await pg.goto(B + "/backoffice/admin/esempio"); carica = pg.locator("form:has(button:has-text('Carica i dati di esempio'))")
        await carica.locator("input[name=conferma]").check(); await carica.locator("button[type=submit]").click()
        await pg.wait_for_selector(".messaggio-ok"); print("OK", await pg.locator(".messaggio-ok").inner_text())
        await pg.reload(); assert "I dati di esempio sono caricati" in await pg.content(); print("OK caricamento sostituito dalla cancellazione")
        q = await (await b.new_context()).new_page()
        if os.environ.get("EFFE_RECUPERO") != "1":
            # senza EFFE_RECUPERO=1 il recupero non si vede e non si puo' usare
            await q.goto(B + "/backoffice/accesso"); assert await q.locator(".recupero").count() == 0
            await q.goto(B + "/backoffice/accesso?recupero=1"); assert await q.locator("h1").inner_text() == "Accedi"
            r = await q.request.post(B + "/api/proprietario", data="{}", headers={"Content-Type": "application/json", "Origin": B})
            assert r.status == 403 and leggi("select count(*) from public.codice_proprietario") == "0", r.status
            r = await q.request.post(B + "/api/proprietario", data='{"codice":"x","nome":"a","cognome":"b","login":"felice","password":"un-altra-password"}', headers={"Content-Type": "application/json", "Origin": B})
            assert r.status == 403; print("OK con utenti presenti il recupero è chiuso: nessun collegamento, l'API risponde 403")
        else:
            # recupero abilitato da chi gestisce il sito: nuovo contesto, password dimenticata
            await q.goto(B + "/backoffice/accesso"); await q.click(".recupero a")
            await q.click("button:has-text('Prepara il codice')"); await q.wait_for_selector("text=Codice pronto")
            await q.fill("#codice", leggi("select codice from public.codice_proprietario")); await q.fill("#nome", "Felice"); await q.fill("#cognome", "Pescatore")
            await q.fill("#login", "felice"); await q.fill("#password", "password-ritrovata"); await q.click("text=Crea ed entra")
            await q.wait_for_url(re.compile(r"/backoffice/?$"))
            assert leggi("select count(*) from operatori where login='felice'") == "1"; print("OK recupero abilitato: stessa utenza, nuova password")
            await pg.goto(B + "/backoffice/admin/operatori"); assert "/backoffice/accesso" in pg.url; print("OK la vecchia sessione è stata chiusa")
        await b.close()
asyncio.run(main())
