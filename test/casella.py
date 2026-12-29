# Casella di invio impostata dalla pagina Configurazione: provider precompilati, password mai mostrata, email di prova.
# Serve un server SMTP di prova: python3 -m aiosmtpd -n -l 127.0.0.1:2525 > smtp.log
# EFFE_URL=... DATABASE_URL=... EFFE_ADMIN=... EFFE_ADMIN_PASSWORD=... SMTP_LOG=smtp.log python3 test/casella.py
import asyncio, os, re, subprocess, time
from playwright.async_api import async_playwright
B = os.environ.get("EFFE_URL", "http://localhost:3000"); DB = os.environ["DATABASE_URL"]
leggi = lambda q: subprocess.run(["psql", "-tA", DB, "-c", q], capture_output=True, text=True).stdout.strip()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await (await b.new_context()).new_page()
        await pg.goto(B + "/backoffice/accesso"); await pg.fill("#login", os.environ["EFFE_ADMIN"]); await pg.fill("#password", os.environ["EFFE_ADMIN_PASSWORD"]); await pg.click("button[type=submit]"); await pg.wait_for_url(re.compile(r"/backoffice/?$"))
        await pg.goto(B + "/backoffice/admin/configurazione")
        await pg.get_by_role("button", name="Usa i dati di Aruba").click()
        assert await pg.input_value("#smtp_host") == "smtps.aruba.it" and await pg.input_value("#smtp_porta") == "465" and await pg.is_checked("input[name=smtp_tls]")
        await pg.get_by_role("button", name="Usa i dati di Microsoft 365 / Outlook").click()
        assert await pg.input_value("#smtp_host") == "smtp.office365.com" and not await pg.is_checked("input[name=smtp_tls]")
        print("OK i pulsanti dei provider compilano server, porta e TLS")
        await pg.fill("#smtp_host", "127.0.0.1"); await pg.fill("#smtp_porta", "2525"); await pg.fill("#smtp_utente", "")
        await pg.fill("#smtp_password", "segreta-della-casella"); await pg.fill("#email_mittente", "Protocollo <protocollo@example.it>")
        await pg.get_by_role("button", name="Salva la casella di invio").click(); await pg.wait_for_selector("text=Casella di invio salvata")
        await pg.goto(B + "/backoffice/admin/configurazione")
        assert await pg.input_value("#smtp_password") == "" and "segreta" not in await pg.content()
        assert await pg.get_attribute("#smtp_password", "placeholder") == "salvata: lascia vuoto per non cambiarla"
        print("OK casella salvata; la password non torna mai nella pagina")
        await pg.fill("#prova_a", "felice@example.it"); await pg.get_by_role("button", name="Invia un'email di prova").click()
        await pg.wait_for_selector("text=Email di prova inviata a felice@example.it", timeout=20000)
        time.sleep(1); log = open(os.environ["SMTP_LOG"]).read()
        assert "Prova di invio da eFFe Document" in log and "protocollo@example.it" in log, log[-500:]
        print("OK l'email di prova parte dalla casella impostata, con il mittente scelto")
        await pg.fill("#smtp_porta", "2599"); await pg.get_by_role("button", name="Salva la casella di invio").click(); await pg.wait_for_selector("text=Casella di invio salvata")
        await pg.fill("#prova_a", "felice@example.it"); await pg.get_by_role("button", name="Invia un'email di prova").click(); await pg.wait_for_selector("text=Invio non riuscito", timeout=30000)
        assert leggi("select smtp_password from configurazione") == "segreta-della-casella"
        print("OK con una porta sbagliata l'errore è chiaro; salvare senza password tiene quella di prima")
        await pg.fill("#smtp_host", ""); await pg.get_by_role("button", name="Salva la casella di invio").click(); await pg.wait_for_selector("text=Casella di invio tolta")
        assert leggi("select smtp_host || '|' || smtp_password from configurazione") == "|"
        print("OK svuotando il server la casella si toglie, password compresa")
        await b.close()
asyncio.run(main())
