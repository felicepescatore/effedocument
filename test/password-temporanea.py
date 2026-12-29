# Dashboard ed "Esci" sempre a portata, password temporanea impostata dall'amministratore.
# Serve un database con i dati di esempio, un amministratore e il server avviato:
# EFFE_URL=http://localhost:3000 DATABASE_URL=... EFFE_ADMIN=admin EFFE_ADMIN_PASSWORD=... python3 test/password-temporanea.py
import asyncio, os, re, subprocess
from playwright.async_api import async_playwright
B = os.environ.get("EFFE_URL", "http://localhost:3000"); DB = os.environ["DATABASE_URL"]
ADMIN, PWD = os.environ["EFFE_ADMIN"], os.environ["EFFE_ADMIN_PASSWORD"]
leggi = lambda q: subprocess.run(["psql", "-tA", DB, "-c", q], capture_output=True, text=True).stdout.strip()

async def entra(b, u, p, larghezza=1280):
    pg = await (await b.new_context(viewport={"width": larghezza, "height": 800})).new_page()
    await pg.goto(B + "/backoffice/accesso"); await pg.fill("#login", u); await pg.fill("#password", p); await pg.click("button[type=submit]"); await pg.wait_for_load_state("networkidle")
    return pg

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        # 1. dashboard ed esci da ogni pagina, per ogni ruolo
        for u in ["protocollo", "responsabile", "collaboratore", "supervisore"]:
            pg = await entra(b, u, u)
            assert pg.url.rstrip("/").endswith("/backoffice"), (u, pg.url)
            assert await pg.locator(".nav a:has-text('Dashboard')[aria-current=page]").count() == 1, u
            # fuori dall'area operatori «La mia dashboard»; dentro c'è la voce Dashboard del menu
            for pagina in ["/sportello", "/sportello/guida"]:
                await pg.goto(B + pagina)
                assert await pg.get_by_role("link", name="La mia dashboard").count() >= 1, (u, pagina)
                assert await pg.get_by_role("button", name="Esci").count() >= 1, (u, pagina)
            await pg.goto(B + "/backoffice/password")
            assert await pg.get_by_role("link", name="La mia dashboard").count() == 0 and await pg.get_by_role("button", name="Esci").count() >= 1
            await pg.locator(".nav a:has-text('Dashboard')").click(); await pg.wait_for_url(re.compile(r"/backoffice$"))
            await pg.locator(".main > .barra-sessione").get_by_role("button", name="Esci").click(); await pg.wait_for_url(re.compile("uscito=1"))
            r = await pg.goto(B + "/backoffice/documenti"); assert "/backoffice/accesso" in pg.url, (u, pg.url)
        print("OK ogni ruolo entra nella sua dashboard e da ogni pagina può tornarci o uscire")
        # su telefono la barra con Esci si vede senza aprire il menu
        pg = await entra(b, "responsabile", "responsabile", 390)
        assert await pg.locator(".main > .barra-sessione").get_by_role("button", name="Esci").is_visible()
        # su schermo basso "Esci" in fondo al menu resta visibile
        ad = await entra(b, ADMIN, PWD)
        await ad.set_viewport_size({"width": 1280, "height": 620})
        assert await ad.locator(".utente-azioni").get_by_role("button", name="Esci").is_visible()
        print("OK «Esci» visibile anche su telefono e su schermi bassi")
        # 2. l'amministratore genera una password temporanea
        coll = await entra(b, "collaboratore", "collaboratore")
        idc = leggi("select id from operatori where login = 'collaboratore'")
        await ad.goto(f"{B}/backoffice/admin/operatori/{idc}")
        await ad.get_by_role("button", name="Genera password temporanea").click()
        codice = (await ad.locator(".password-valore code").inner_text(timeout=10000)).strip()
        assert re.fullmatch(r"[A-Z2-9]{4}(-[A-Z2-9]{4}){3}", codice), codice
        assert leggi(f"select cambio_password from operatori where id = {idc}") == "t"
        assert codice not in leggi(f"select password from operatori where id = {idc}")
        await coll.goto(B + "/backoffice/documenti"); assert "/backoffice/accesso" in coll.url
        print("OK la password temporanea compare una volta, è salvata solo come impronta e chiude le sessioni dell'operatore")
        await ad.goto(B + "/backoffice/admin/operatori"); assert await ad.locator("tr:has-text('collaboratore') >> text=password temporanea").count() == 1
        # la vecchia password non vale più
        pg = await entra(b, "collaboratore", "collaboratore"); assert await pg.locator(".messaggio-errore").count() == 1
        # 3. al primo accesso deve sceglierne una nuova: nessuna altra pagina finché non lo fa
        pg = await entra(b, "collaboratore", codice)
        assert "/backoffice/nuova-password" in pg.url, pg.url
        for pagina in ["/backoffice", "/backoffice/documenti", "/backoffice/password"]:
            await pg.goto(B + pagina); assert "/backoffice/nuova-password" in pg.url, pagina
        await pg.goto(B + "/sportello"); assert await pg.get_by_role("link", name="La mia dashboard").count() == 0
        await pg.goto(B + "/backoffice/nuova-password")
        await pg.fill("#nuova", "corta"); await pg.fill("#conferma", "corta"); await pg.click("main button[type=submit]")
        await pg.wait_for_timeout(300)
        await pg.fill("#nuova", codice); await pg.fill("#conferma", codice); await pg.click("main button[type=submit]")
        await pg.wait_for_selector("text=diversa da quella temporanea")
        await pg.fill("#nuova", "Collaboratore-nuova-2026"); await pg.fill("#conferma", "Collaboratore-nuova-2026"); await pg.click("main button[type=submit]")
        await pg.wait_for_url(re.compile(r"/backoffice$")); assert leggi(f"select cambio_password from operatori where id = {idc}") == "f"
        print("OK al primo accesso deve scegliere una password sua, diversa e di almeno 12 caratteri, poi entra nella dashboard")
        pg = await entra(b, "collaboratore", "Collaboratore-nuova-2026"); assert pg.url.rstrip("/").endswith("/backoffice")
        # anche la password scritta a mano dall'amministratore e' temporanea
        await ad.goto(f"{B}/backoffice/admin/operatori/{idc}")
        assert await ad.get_by_label("Imposta una password temporanea").count() == 1
        await ad.fill("#password", "collaboratore-di-prova"); await ad.get_by_role("button", name="Salva").click(); await ad.wait_for_url(re.compile("fatto=1"))
        assert leggi(f"select cambio_password from operatori where id = {idc}") == "t"
        pg = await entra(b, "collaboratore", "collaboratore-di-prova"); assert "/backoffice/nuova-password" in pg.url, pg.url
        # all'amministratore non si offre il reset di sé stesso
        ida = leggi(f"select id from operatori where login = '{ADMIN}'")
        await ad.goto(f"{B}/backoffice/admin/operatori/{ida}"); assert await ad.get_by_role("button", name="Genera password temporanea").count() == 0
        assert await ad.locator("#password").count() == 0
        print("OK anche la password scritta a mano dall'amministratore va cambiata al primo accesso; nessun reset di sé stessi")
        await b.close()
asyncio.run(main())

