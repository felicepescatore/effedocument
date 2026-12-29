# Scadenza della sessione per inattivita', impostabile in Configurazione.
# EFFE_URL=... DATABASE_URL=... EFFE_ADMIN=... EFFE_ADMIN_PASSWORD=... python3 test/scadenza.py
import asyncio, os, re, subprocess, time
from playwright.async_api import async_playwright
B = os.environ.get("EFFE_URL", "http://localhost:3000"); DB = os.environ["DATABASE_URL"]
leggi = lambda q: subprocess.run(["psql", "-tA", DB, "-c", q], capture_output=True, text=True).stdout.strip()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await (await b.new_context()).new_page()
        leggi(f"delete from sessioni where id_operatore = (select id from operatori where login = '{os.environ['EFFE_ADMIN']}')"); leggi("update configurazione set scadenza_minuti = 30")
        await pg.goto(B + "/backoffice/accesso"); await pg.fill("#login", os.environ["EFFE_ADMIN"]); await pg.fill("#password", os.environ["EFFE_ADMIN_PASSWORD"]); await pg.click("button[type=submit]"); await pg.wait_for_url(re.compile(r"/backoffice/?$"))
        ida = leggi(f"select id from operatori where login = '{os.environ['EFFE_ADMIN']}'")
        resta = lambda: int(leggi(f"select extract(epoch from max(scade) - now())::int from sessioni where id_operatore = {ida}"))
        assert 1740 < resta() <= 1800, resta(); print("OK di base la sessione scade dopo 30 minuti senza attività")
        await pg.goto(B + "/backoffice/admin/configurazione")
        await pg.eval_on_selector("#scadenza_minuti", "e => e.removeAttribute('min')")  # prova il controllo del server
        await pg.fill("#scadenza_minuti", "2"); await pg.click("form:has(#scadenza_minuti) button[type=submit]")
        await pg.wait_for_selector("text=tra 5 e 480 minuti"); print("OK meno di 5 minuti non si può")
        await pg.fill("#scadenza_minuti", "45"); await pg.click("form:has(#scadenza_minuti) button[type=submit]"); await pg.wait_for_selector("text=Scadenza salvata: 45 minuti")
        # i due salvataggi sono separati: salvare l'organizzazione non tocca la scadenza
        await pg.fill("#ente", "Valfiorita"); await pg.fill("#sigla", "VF"); await pg.click("form:has(#ente) button[type=submit]"); await pg.wait_for_selector("text=Dati dell'organizzazione salvati")
        assert leggi("select scadenza_minuti from configurazione") == "45"; print("OK organizzazione e scadenza si salvano separatamente")
        await pg.goto(B + "/backoffice/admin/servizi"); assert 2640 < resta() <= 2700, resta(); print("OK con 45 minuti in Configurazione, ogni pagina aperta la prolunga di 45 minuti")
        leggi(f"update sessioni set scade = now() - interval '1 second' where id_operatore = {ida}")
        await pg.goto(B + "/backoffice/admin/operatori"); assert "scaduta=1" in pg.url, pg.url
        assert await pg.locator("text=La sessione è scaduta dopo 45 minuti senza attività").count() == 1
        print("OK scaduta: si torna all'accesso, con il messaggio")
        await pg.fill("#login", os.environ["EFFE_ADMIN"]); await pg.fill("#password", os.environ["EFFE_ADMIN_PASSWORD"]); await pg.click("button[type=submit]"); await pg.wait_for_url(re.compile(r"/backoffice/?$"))
        r = await pg.request.get(B + "/api/sessione"); s1 = (await r.json())["secondi"]; time.sleep(2)
        r = await pg.request.get(B + "/api/sessione"); s2 = (await r.json())["secondi"]; assert s2 < s1, (s1, s2)
        print("OK il controllo della pagina non prolunga la sessione")
        await pg.goto(B + "/backoffice/admin/avvisi"); await pg.wait_for_timeout(500)
        leggi(f"update sessioni set scade = now() + interval '50 seconds' where id_operatore = {ida}")
        await pg.evaluate("document.dispatchEvent(new Event('submit'))")
        await pg.wait_for_selector("[role=alertdialog]:has-text('La sessione sta per scadere')", timeout=10000)
        assert await pg.evaluate("document.activeElement.textContent") == "Resta collegato"
        await pg.get_by_role("button", name="Resta collegato").click(); await pg.wait_for_selector("[role=alertdialog]", state="detached", timeout=5000)
        assert 2640 < resta() <= 2700, resta(); print("OK un minuto prima compare l'avviso; «Resta collegato» la prolunga")
        leggi(f"update sessioni set scade = now() + interval '5 seconds' where id_operatore = {ida}")
        await pg.evaluate("document.dispatchEvent(new Event('submit'))")  # la pagina ricontrolla quanto manca
        await pg.wait_for_url(re.compile("scaduta=1"), timeout=20000); print("OK lasciata aperta, la pagina passa da sola all'accesso quando la sessione scade")
        leggi("update configurazione set scadenza_minuti = 30")
        await b.close()
asyncio.run(main())
