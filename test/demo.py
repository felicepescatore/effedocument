# Modalita' demo: striscia, credenziali di prova, password protette, ripristino a mano e notturno.
# Serve un database senza dati veri, un amministratore e il server avviato:
# EFFE_URL=http://localhost:3000 DATABASE_URL=... EFFE_ADMIN=admin EFFE_ADMIN_PASSWORD=... python3 test/demo.py
import asyncio, os, re, subprocess, time
from playwright.async_api import async_playwright
B = os.environ.get("EFFE_URL", "http://localhost:3000"); DB = os.environ["DATABASE_URL"]
leggi = lambda q: subprocess.run(["psql", "-tA", DB, "-c", q], capture_output=True, text=True).stdout.strip()

async def entra(b, u, p):
    pg = await (await b.new_context()).new_page()
    await pg.goto(B + "/backoffice/accesso"); await pg.fill("#login", u); await pg.fill("#password", p); await pg.click("button[type=submit]"); await pg.wait_for_load_state("networkidle")
    return pg

async def invia(b, oggetto, allegato=None):
    s = await (await b.new_context()).new_page()
    await s.goto(B + "/sportello/invia"); await s.click("a.servizio:has-text('Certificati')"); await s.wait_for_selector("#nome")
    await s.fill("#nome", "Ugo"); await s.fill("#cognome", "Neri"); await s.fill("#email", "ugo.neri@example.com"); await s.fill("#oggetto", oggetto)
    if allegato: await s.set_input_files("#allegato", allegato)
    await s.click("main button[type=submit]"); await s.wait_for_url(re.compile("ricevuta"))

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ad = await entra(b, os.environ["EFFE_ADMIN"], os.environ["EFFE_ADMIN_PASSWORD"])
        await ad.goto(B + "/backoffice/admin/esempio")
        await ad.check("input[name=conferma] >> nth=0"); await ad.get_by_role("button", name="Attiva la modalità demo").click(); await ad.wait_for_url(re.compile("demo=1"))
        assert leggi("select demo from configurazione") == "t"
        iniziali = leggi("select count(*) from documenti")
        anon = await (await b.new_context()).new_page()
        for pagina in ["/", "/sportello", "/sportello/guida", "/backoffice/accesso"]:
            await anon.goto(B + pagina); assert await anon.locator(".avviso-demo").count() == 1, pagina
        assert await anon.locator(".credenziali-demo code:has-text('responsabile')").count() == 1
        print("OK modalità demo: striscia su ogni pagina e operatori di prova mostrati all'accesso; dati ripristinati:", iniziali, "documenti")
        r = await entra(b, "responsabile", "responsabile")
        await r.goto(B + "/backoffice/password"); assert await r.locator("text=non si può cambiare").count() == 1 and await r.locator("#nuova").count() == 0
        print("OK gli operatori di prova non cambiano la password")
        open("/tmp/effe-demo.pdf", "wb").write(b"%PDF-1.4\n%demo\n")
        await invia(b, "Richiesta di un visitatore della demo, da togliere", "/tmp/effe-demo.pdf")
        nome = leggi("select allegato from documenti where oggetto like '%visitatore della demo%'")
        cartella = os.environ.get("EFFE_UPLOADS", "uploads"); file = os.path.join(cartella, nome)
        assert nome and os.path.exists(file), file
        os.utime(file, (time.time() - 7200, time.time() - 7200))  # caricato due ore fa
        recente = os.path.join(cartella, "invio-appena-caricato.pdf"); open(recente, "wb").write(b"x")  # un invio in corso
        assert int(leggi("select count(*) from documenti")) == int(iniziali) + 1
        await ad.goto(B + "/backoffice/admin/esempio"); await ad.get_by_role("button", name="Ripristina adesso").click(); await ad.wait_for_url(re.compile("ripristinata=1"))
        assert leggi("select count(*) from documenti") == iniziali and leggi("select count(*) from documenti where oggetto like '%visitatore della demo%'") == "0"
        assert not os.path.exists(file), "l'allegato del visitatore doveva sparire"
        assert os.path.exists(recente), "un file caricato da meno di un'ora resta"; os.remove(recente)
        print("OK «Ripristina adesso» toglie quanto aggiunto dai visitatori, compresi i loro allegati, e ricarica gli esempi")
        await invia(b, "Altra richiesta di un visitatore, per la notte")
        leggi("update configurazione set demo_ripristino = now() - interval '2 days'")
        await anon.goto(B + "/sportello")
        for _ in range(40):
            if leggi("select count(*) from documenti where oggetto like '%per la notte%'") == "0": break
            time.sleep(0.5)
        assert leggi("select count(*) from documenti where oggetto like '%per la notte%'") == "0"
        assert leggi("select demo_ripristino > now() - interval '1 minute' from configurazione") == "t"
        await anon.goto(B + "/sportello"); time.sleep(2); assert leggi("select count(*) from documenti") == iniziali
        print("OK ripristino notturno: la prima visita dopo le 3 riporta i dati all'esempio, una volta sola")
        await ad.goto(B + "/backoffice/admin/esempio"); await ad.get_by_role("button", name="Disattiva la modalità demo").click(); await ad.wait_for_url(re.compile("demo=0"))
        await anon.goto(B + "/"); assert await anon.locator(".avviso-demo").count() == 0
        print("OK disattivata: il sito torna normale")
        await b.close()
asyncio.run(main())
