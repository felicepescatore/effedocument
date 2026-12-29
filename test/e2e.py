# Test completo del workflow. Serve un database con i dati di esempio caricati
# (EFFE_DATI_ESEMPIO=1 npm run db:setup) e il server avviato: EFFE_URL=http://localhost:3000 python3 test/e2e.py
import asyncio, re, sys
from playwright.async_api import async_playwright
import os
B=os.environ.get("EFFE_URL","http://localhost:3000")
ok=lambda m: print("OK ", m)
async def login(b, u):
    ctx = await b.new_context(viewport={"width":1300,"height":900}); pg = await ctx.new_page()
    await pg.goto(B+"/backoffice/accesso"); await pg.fill("#login",u); await pg.fill("#password",u)
    await pg.click("button[type=submit]"); await pg.wait_for_url(re.compile(r"/backoffice/?$"))
    return pg
async def avanza(pg, doc, stato=None, nota="", file=None):
    await pg.goto(f"{B}/backoffice/documenti/{doc}/stato")
    if stato is not None: await pg.check(f"input[name=stato][value='{stato}']")
    if nota: await pg.fill("#nota", nota)
    if file: await pg.set_input_files("#allegato", file)
    await pg.click(".contenuto button[type=submit]"); await pg.wait_for_url(re.compile(r"fatto=1"))
async def stato_doc(pg, doc):
    await pg.goto(f"{B}/backoffice/documenti/{doc}")
    return (await pg.locator(".dettaglio-testa .stato").inner_text()).strip(), (await pg.locator(".riepilogo dd").nth(3).inner_text()).strip()
async def main():
    open("/tmp/effe-e2e-prova.pdf","wb").write(b"%PDF-1.4\n%prova\n")
    async with async_playwright() as p:
        b = await p.chromium.launch()
        # 1. sportello
        pg = await (await b.new_context()).new_page()
        await pg.goto(B+"/sportello/invia"); await pg.click("a.servizio:has-text('Accesso ai documenti')"); await pg.wait_for_selector("#nome")
        await pg.fill("#nome","Elena"); await pg.fill("#cognome","Russo"); await pg.fill("#email","elena.russo@example.com")
        await pg.fill("#oggetto","Richiesta copia della concessione edilizia n. 45/2019")
        await pg.set_input_files("#allegato","/tmp/effe-e2e-prova.pdf")
        await pg.click("main button[type=submit]"); await pg.wait_for_url(re.compile("ricevuta"))
        prot = await pg.locator(".prot-num").inner_text(); ok(f"sportello: protocollo {prot}")
        num = int(re.match(r"\D*(\d+)/", prot).group(1))
        # trova id documento
        felice = await login(b,"responsabile")
        assert re.fullmatch(r"[A-Za-z]*\d+/\d{4}", prot), prot
        await felice.goto(B+"/backoffice/documenti?q="+prot)
        href = await felice.locator("table.dati tbody tr").first.locator("a[title=Dettagli]").get_attribute("href")
        doc = int(href.rsplit("/",1)[1]); ok(f"ricerca per protocollo nell'elenco: documento {doc}")
        s = await stato_doc(felice, doc); assert s[0]=="Assegnato" and "Giorgio" in s[1], s; ok(f"assegnato al responsabile {s}")
        # allegato apribile da operatore
        file = prot.replace("/", "-") + "_effe-e2e-prova.pdf"
        r = await felice.request.get(B+f"/allegati/{file}"); assert r.status==200, r.status; ok("allegato servito agli operatori")
        anon = await (await b.new_context()).new_page(); r = await anon.request.get(B+f"/allegati/{file}"); assert r.status==401; ok("allegato negato ai visitatori")
        # 2. riassegna a mario
        await felice.goto(f"{B}/backoffice/documenti/{doc}/assegnatario"); await felice.select_option("#operatore", label="Mario Rossi")
        await felice.click(".contenuto button[type=submit]"); await felice.wait_for_url(re.compile("fatto=1"))
        s = await stato_doc(felice, doc); assert "Mario" in s[1], s; ok(f"riassegnato {s}")
        mario = await login(b,"collaboratore")
        await avanza(mario, doc); s = await stato_doc(mario, doc); assert s[0]=="Lavorazione", s; ok(f"mario: {s}")
        await mario.goto(f"{B}/backoffice/documenti/{doc}/stato"); await mario.click(".contenuto button[type=submit]")
        await mario.wait_for_selector(".messaggio-errore, :invalid"); ok("risposta obbligatoria verso predisposto")
        await avanza(mario, doc, nota="Gentile Elena, trova in allegato la copia richiesta.")
        s = await stato_doc(felice, doc); assert s[0]=="Predisposto" and "Giorgio" in s[1], s; ok(f"predisposto al responsabile {s}")
        # felice rimanda indietro, poi mario ripresenta, poi felice valida
        await avanza(felice, doc, stato=2, nota="Aggiungi il numero di pratica.")
        s = await stato_doc(felice, doc); assert s[0]=="Lavorazione" and "Mario" in s[1], s; ok(f"rimandato in lavorazione {s}")
        await avanza(mario, doc, nota="Gentile Elena, trova in allegato la copia della concessione 45/2019.")
        await avanza(felice, doc, stato=4, nota="Va bene.")
        s = await stato_doc(felice, doc); assert s[0]=="Validato" and "Mario" in s[1], s; ok(f"validato, torna al collaboratore {s}")
        await mario.goto(f"{B}/backoffice/documenti/{doc}/risposta")
        t = await mario.locator(".contenuto").inner_text(); assert "non è ancora configurato" in t; ok("pagina risposta: avviso SMTP mancante")
        await mario.click(".contenuto button[type=submit]"); await mario.wait_for_selector(".messaggio-errore"); ok("invio senza SMTP: errore chiaro")
        await avanza(mario, doc); s = await stato_doc(mario, doc); assert s[0]=="Evaso", s; ok(f"evaso {s}")
        # 3. workflow avanzato: doc 21 validato -> anna autorizza -> mario evade
        anna = await login(b,"supervisore")
        did = 0
        await anna.goto(B+"/backoffice/documenti")
        did = int((await anna.locator("a:has-text('Avanza')").first.get_attribute("href")).split("/")[3])
        await avanza(anna, did, stato=5, nota="Autorizzato.")
        s = await stato_doc(anna, did); assert s[0]=="Autorizzato" and "Mario" in s[1], s; ok(f"supervisore autorizza {s}")
        await avanza(mario, did); s = await stato_doc(mario, did); assert s[0]=="Evaso", s; ok(f"avanzato evaso {s}")
        # 4. protocollatore in uscita
        proto = await login(b,"protocollo")
        await proto.goto(B+"/backoffice/protocollo/uscita")
        await proto.select_option("#servizio", label="Rimborso TARI"); await proto.select_option("#modalita", label="E-mail")
        await proto.fill("#cognome","Studio Bianchi"); await proto.fill("#email","info@studiobianchi.example.com"); await proto.fill("#oggetto","Trasmissione del provvedimento di rimborso")
        await proto.click(".contenuto button[type=submit]"); await proto.wait_for_url(re.compile("/protocollo/fatto/"))
        uscita = await proto.locator(".prot-num").inner_text()
        assert int(re.match(r"\D*(\d+)/", uscita).group(1)) > num and uscita.endswith(prot[-5:]), (prot, uscita)
        ok("protocollo in uscita, stessa numerazione dell'ingresso: " + uscita)
        # cambio servizio da protocollatore su un documento da assegnare (servizio senza responsabile)
        await proto.goto(B+"/backoffice/documenti?q=Galli")
        h = await proto.locator("a:has-text('Cambia')").first.get_attribute("href"); await proto.goto(B+h)
        await proto.select_option("#servizio", label="Rimborso TARI"); await proto.click(".contenuto button[type=submit]"); await proto.wait_for_url(re.compile("fatto=1"))
        ok("protocollatore sposta un documento da assegnare")
        # 5. report: li vede il supervisore, in pagina e in Excel
        rep = await login(b,"supervisore")
        for k in range(4):
            await rep.goto(B+f"/backoffice/report?report={k}"); assert await rep.locator(".gruppo-report table.dati").count() == 1, k
            r = await rep.request.get(B+f"/backoffice/esporta?report={k}"); assert r.status==200 and len(await r.body())>500, r.status
        open("/tmp/effe-e2e-report.xlsx","wb").write(await r.body())
        ok("i quattro report in pagina e in Excel")
        r = await proto.request.get(B+"/backoffice/esporta?report=0"); assert r.status==401; ok("il protocollatore non scarica i report")
        # 6. permessi: collaboratore non entra in admin, supervisore nemmeno
        await mario.goto(B+"/backoffice/admin/operatori"); assert mario.url.rstrip("/").endswith("/backoffice"); ok("collaboratore rimandato fuori dall'amministrazione")
        await rep.goto(B+"/backoffice/admin/servizi"); assert rep.url.rstrip("/").endswith("/backoffice"); ok("supervisore rimandato fuori dall'amministrazione")
        # 7. password
        await mario.goto(B+"/backoffice/password"); await mario.fill("#attuale","sbagliata"); await mario.fill("#nuova","nuovapassword1"); await mario.fill("#conferma","nuovapassword1")
        await mario.click(".contenuto button[type=submit]"); await mario.wait_for_selector(".messaggio-errore"); ok("password attuale sbagliata respinta")
        await b.close()
asyncio.run(main())
