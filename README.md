# eFFe Document 2.0.0

Riscrittura di eFFe Document in **TypeScript con Next.js e React**, con database **PostgreSQL**.
Nasce dalla versione PHP del 2010 (l'ultima, la 1.5.0, resta nel ramo `versione-php` e nel tag `v1.5.0`): sportello pubblico con
invio delle richieste e protocollo immediato, protocollo in ingresso e in uscita con numerazione unica annuale,
workflow semplice e avanzato, assegnazioni, risposte via email, ricerca nell'elenco dei documenti, report con
esportazione in Excel, amministrazione di servizi, operatori, avvisi e domande frequenti.

Rispetto alla versione PHP non ci sono più gli uffici (bastano tipologie e servizi), il ruolo «visualizzatore report»
(i report li vedono amministratore e supervisore), il codice a barre, l'esportazione in PDF, il fax tra le modalità di
ricezione (sostituito dalla PEC) e l'accesso con LDAP.

Si pubblica gratis su **Vercel** (piano Hobby) con un database **Neon** (piano Free).

## Pubblicare su Vercel con Neon

Serve un account GitHub con accesso a questo repository. Bastano pochi minuti e nessuna riga di comando.

1. Su [vercel.com](https://vercel.com) entra con GitHub e scegli **Add New → Project**, poi importa il repository `effedocument`
   lasciando le impostazioni proposte (il framework, Next.js, viene riconosciuto da solo). Premi **Deploy**.
2. Nel progetto apri **Storage → Create Database → Neon** (Postgres), accetta i valori proposti e collegalo al progetto.
   Vercel aggiunge da solo la variabile `DATABASE_URL`.
3. Sempre in **Storage**, crea un **Blob** store e collegalo: serve per gli allegati.
4. Apri **Deployments** e scegli **Redeploy** sull'ultimo deploy, perché le nuove variabili valgano.

Le tabelle si creano da sole (alla build e, se serve, alla prima richiesta). Da quel momento ogni push su `main`
pubblica una nuova versione.

### Il primo amministratore

Dopo l'installazione non esiste nessun utente e non ci sono password iniziali. Il sito riconosce il proprietario
perché è l'unico che può leggere il database:

1. apri `/backoffice` (o *Area operatori* dalla pagina iniziale): compare **Crea il primo utente**;
2. premi **Prepara il codice**: il sito lo scrive nel database e non lo mostra;
3. su Vercel apri **Storage**, il database, la tabella `codice_proprietario` e copia il valore di `codice`
   (oppure esegui `select codice from public.codice_proprietario;`);
4. nella pagina scrivi codice, nome, cognome, nome utente e password (almeno 12 caratteri) e premi **Crea ed entra**.

Il codice vale un'ora e una volta sola.

**Se l'unico amministratore non riesce più a entrare.** Il recupero è chiuso finché non lo apri tu dalle impostazioni
del sito, così nessuno può nemmeno provarci:

1. su Vercel, in **Settings > Environment Variables**, aggiungi `EFFE_RECUPERO` con valore `1` e ripubblica;
2. nella pagina di accesso compare **Recupera l'accesso dell'amministratore**: stesso modulo e stesso codice letto dal
   database; con il nome utente esistente ne cambia la password e chiude le sue sessioni aperte;
3. appena sei entrato, **togli `EFFE_RECUPERO`** e ripubblica.

Se qualcosa non va:

- **«Non ancora attiva»**: manca `DATABASE_URL`, oppure non hai ripubblicato dopo averla aggiunta;
- **compare l'accesso invece di «Crea il primo utente»**: il database contiene già degli utenti; se è quello giusto, usa il recupero (con `EFFE_RECUPERO=1`);
- **la tabella del codice è vuota**: non hai premuto «Prepara il codice», il codice è già stato usato o stai guardando un altro database o un altro ramo di Neon;
- **«I dati non sono corretti»**: codice sbagliato o scaduto, preparane un altro.

### Password degli operatori

L'amministratore non sceglie mai la password definitiva di un operatore. Dalla scheda dell'operatore può
scriverne una in «Imposta una password temporanea» oppure, in «Password dimenticata», farla generare al sito
(16 caratteri, mostrati una volta sola). In entrambi i casi le sessioni aperte dell'operatore si chiudono e,
al primo accesso, l'operatore deve sceglierne una sua di almeno 12 caratteri prima di poter fare altro.

### Dati di esempio

Per provare il sistema senza inserire tutto a mano, l'amministratore può caricare i dati di esempio dalla pagina
**Modalità demo** dell'amministrazione, dopo *Configurazione*: 3 tipologie con 5 servizi (una con workflow avanzato),
un operatore per ruolo, 9 documenti in stati diversi, avvisi e domande frequenti. Sono gli stessi della demo interattiva.
Gli operatori di prova hanno password uguale al nome utente:

| Nome utente | Ruolo |
| --- | --- |
| protocollo | protocollatore |
| responsabile | responsabile del servizio |
| collaboratore | collaboratore |
| supervisore | supervisore |

Se il database contiene già dei dati, la pagina lo dice prima del caricamento: i dati di esempio si aggiungerebbero e si
mescolerebbero con quelli esistenti. Dalla stessa pagina si cancellano con un clic, dopo aver visto che cosa verrà tolto:
i dati di esempio e i documenti finiti nei servizi di esempio. Gli amministratori e i dati veri restano.

### Modalità demo

Per usare il sito come demo pubblica, dall'amministrazione apri «Modalità demo» e attiva la
**modalità demo** (solo su un sito senza dati veri). Da quel momento:

- in cima a ogni pagina compare la striscia «Sito dimostrativo» e la pagina di accesso mostra gli
  operatori di prova (`protocollo`, `responsabile`, `collaboratore`, `supervisore`, `report`, password uguale al nome utente);
- ogni notte alle 3 (ora italiana) i dati di esempio vengono cancellati e ricaricati, con tutto ciò che i
  visitatori vi hanno aggiunto, allegati compresi (in Vercel Blob restano solo i file ancora usati). Non serve configurare nulla su Vercel: se ne accorge la prima visita dopo
  le 3. Dalla stessa pagina c'è anche «Ripristina adesso»;
- gli operatori di prova non possono cambiare la propria password;
- le risposte ai richiedenti non partono per email: vengono solo segnate come inviate.
- il registro delle operazioni tiene solo le più recenti (di base 1000, modificabile nella pagina Modalità demo).

Gli amministratori non sono mai toccati e restano gli unici ad accedere all'amministrazione.

### Variabili d'ambiente

| Variabile | Obbligatoria | A cosa serve |
| --- | --- | --- |
| `DATABASE_URL` | sì | Database PostgreSQL. Con Neon la aggiunge Vercel. |
| `BLOB_READ_WRITE_TOKEN` o `BLOB_STORE_ID` | in produzione | Allegati su Vercel Blob (privato). Li aggiunge Vercel collegando lo store. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` | no | Casella da cui partono le risposte, se non la imposti in *Configurazione > Configurazione email* (che ha la precedenza). |
| `EMAIL_MITTENTE` | no | Mittente usato con le variabili SMTP qui sopra. |
| `EFFE_RECUPERO` | no | `1` apre il recupero dell'accesso dell'amministratore; toglila appena hai finito. |
| `EFFE_DATI_ESEMPIO` | no | Con `1`, `npm run db:setup` carica anche i dati di esempio. |

Limiti dei piani gratuiti: Vercel Hobby è per uso non commerciale; Neon Free offre 1 GB di dati per progetto e
sospende il database dopo 5 minuti senza richieste (la prima pagina dopo una pausa impiega qualche secondo).
Il caricamento degli allegati è limitato a 3 MB, come nella versione PHP.

## Sviluppo in locale

Servono Node.js 22 o successivo e PostgreSQL.

```bash
cp .env.example .env.local      # imposta DATABASE_URL
npm install
npm run db:setup                # tabelle (EFFE_DATI_ESEMPIO=1 per i dati di esempio)
npm run dev                     # http://localhost:3000
```

In locale gli allegati vanno nella cartella `uploads/`.

Test:

- `TEST_DATABASE_URL=postgres://.../effe_test npm test`: il primo amministratore e il codice del proprietario
  (su un database usa e getta, perché le tabelle vengono cancellate);
- con il server avviato e Playwright installato (`pip install playwright`):
  `EFFE_URL=http://localhost:3000 DATABASE_URL=... python3 test/primo-amministratore.py` su un database vuoto, poi
  `python3 test/dati-esempio.py` (caricamento cancellazione dei dati disempio),
  `python3 test/permessi.py` (documenti e allegati non visibili, limite degli invii dallo sportello),
  `python3 test/password-temporanea.py` (dashboard ed «Esci» da ogni pagina, password temporanea),
  `python3 test/demo.py` (modalità demo), `python3 test/casella.py` (configurazione email), `python3 test/scadenza.py` (scadenza della sessione) e
  `EFFE_URL=http://localhost:3000 python3 test/e2e.py` per tutto il workflow (sportello, assegnazione, lavorazione,
  validazione, supervisore, protocollo in uscita, report).

## Com'è fatto

- `src/app/sportello/guida`: la Guida utente, pubblica (testi in `src/lib/guida.ts`); la Guida di sistema è in `src/app/backoffice/(app)/guida`, per gli operatori collegati.
- `src/app/sportello`: l'area pubblica (invio in tre passi, avvisi, domande frequenti e ricerca tra le domande).
- `src/app/backoffice`: accesso, dashboard, documenti, workflow, protocollo, report, amministrazione.
- `src/lib/dominio.ts`: stati, ruoli, priorità e regole del workflow, identiche a `common/core/core.php`.
- `src/lib/dati.ts`, `src/lib/protocollo.ts`, `src/lib/report.ts`: accesso al database, protocollazione, report.
- `db/schema.sql`: struttura del database; `src/lib/dati-esempio.mjs`: dati di esempio.
- `src/lib/proprietario.ts`, `src/app/api/proprietario`: creazione del primo amministratore.

Differenze rispetto alla versione PHP:

- nessun utente o password predefiniti: il primo amministratore si crea con il codice del proprietario;
- password degli operatori salvate solo come impronta (scrypt), di almeno 12 caratteri; sessioni nel database
  (nel cookie un segreto casuale, nel database solo la sua impronta), chiuse quando cambia la password;
- al massimo 10 tentativi di accesso falliti ogni 15 minuti dallo stesso indirizzo;
- gli allegati si aprono solo da operatori collegati;
- le note e le risposte sono testo semplice (niente editor HTML);
- il numero di protocollo viene assegnato dentro una transazione, quindi due invii contemporanei non prendono lo stesso numero;
- il registro delle operazioni sta nella tabella `registro` invece che in un file.

## Licenza

Copyright © 2010-2026 Felice Pescatore ([felicepescatore.it](https://www.felicepescatore.it)).

Dalla versione 2.0.0 eFFe Document è distribuito con la licenza **PolyForm Strict 1.0.0** (testo completo in
[`LICENSE.md`](LICENSE.md), originale su [polyformproject.org](https://polyformproject.org/licenses/strict/1.0.0)).
In breve: il codice si può leggere e usare per scopi personali, di studio, di ricerca o comunque non commerciali,
anche da enti pubblici, scuole e organizzazioni non profit. Non si può modificare, ridistribuire né usare a fini
commerciali senza un accordo con l'autore. Questo riassunto non sostituisce il testo della licenza.

Le versioni PHP fino alla 1.5.0 (ramo `versione-php`) restano con la licenza GPL con cui sono state pubblicate.
I caratteri Atkinson Hyperlegible in `public/fonts` hanno la loro licenza (SIL Open Font License, file accanto).
