# eFFe Document 2.0.0

Riscrittura di eFFe Document in **TypeScript con Next.js e React**, con database **PostgreSQL**.
Replica le funzioni della versione PHP (cartella `effedocument/` del repository): sportello pubblico con
invio delle richieste e protocollo immediato, protocollo in ingresso e in uscita, workflow semplice e
avanzato, assegnazioni, risposte via email, ricerca, report con esportazione in PDF ed Excel,
codice a barre, amministrazione di servizi, uffici, operatori, avvisi e domande frequenti, accesso LDAP.

Si pubblica gratis su **Vercel** (piano Hobby) con un database **Neon** (piano Free).

## Pubblicare su Vercel con Neon

Serve un account GitHub con accesso a questo repository. Bastano pochi minuti e nessuna riga di comando.

1. Su [vercel.com](https://vercel.com) entra con GitHub e scegli **Add New → Project**, poi importa il repository `effedocument`.
2. In **Root Directory** indica `nextjs`. Il framework viene riconosciuto da solo (Next.js).
3. In **Environment Variables** aggiungi `SESSION_SECRET` con una stringa casuale lunga
   (ad esempio il risultato di `openssl rand -base64 32`, o una frase lunga di almeno 32 caratteri).
4. Premi **Deploy**. Il primo deploy non riesce a leggere il database: è normale, manca ancora.
5. Nel progetto apri **Storage → Create Database → Neon** (Postgres), accetta i valori proposti e collegalo al progetto.
   Vercel aggiunge da solo la variabile `DATABASE_URL`.
6. Sempre in **Storage**, crea un **Blob** store e collegalo: serve per gli allegati.
7. Apri **Deployments** e scegli **Redeploy** sull'ultimo deploy.

A ogni build lo script `scripts/db-setup.mjs` crea le tabelle mancanti; se il database è vuoto carica i
dati di esempio. Da quel momento ogni push sul ramo collegato pubblica una nuova versione.

### Utenti di prova

| Nome utente | Password | Ruolo |
| --- | --- | --- |
| admin | admin | amministratore |
| proto1 | proto1 | protocollatore |
| felice | felice | responsabile del servizio |
| mario | mario | collaboratore |
| anna | anna | supervisore |
| report | report | visualizzatore report |

**Il sito è pubblico: cambia subito queste password** (menu in basso a sinistra, *Password*, e per gli altri
operatori *Operatori* nell'amministrazione), oppure disattiva gli operatori che non usi.
Per partire senza dati di esempio imposta `EFFE_SENZA_DEMO=1` (e facoltativamente `EFFE_PASSWORD_ADMIN`)
prima del primo deploy: verrà creato solo l'amministratore.

### Variabili d'ambiente

| Variabile | Obbligatoria | A cosa serve |
| --- | --- | --- |
| `DATABASE_URL` | sì | Database PostgreSQL. Con Neon la aggiunge Vercel. |
| `SESSION_SECRET` | sì | Firma il cookie di accesso degli operatori. Almeno 16 caratteri, meglio 32. |
| `BLOB_READ_WRITE_TOKEN` o `BLOB_STORE_ID` | in produzione | Allegati su Vercel Blob (privato). Li aggiunge Vercel collegando lo store. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` | per le email | Server per inviare le risposte ai richiedenti. |
| `EMAIL_MITTENTE` | per le email | Indirizzo del mittente (altrimenti quello in *Configurazione*). |
| `EFFE_SENZA_DEMO`, `EFFE_PASSWORD_ADMIN` | no | Primo avvio senza dati di esempio. |

Limiti dei piani gratuiti: Vercel Hobby è per uso non commerciale; Neon Free offre 1 GB di dati per progetto e
sospende il database dopo 5 minuti senza richieste (la prima pagina dopo una pausa impiega qualche secondo).
Il caricamento degli allegati è limitato a 3 MB, come nella versione PHP.

## Sviluppo in locale

Servono Node.js 22 o successivo e PostgreSQL.

```bash
cd nextjs
cp .env.example .env.local      # imposta DATABASE_URL e SESSION_SECRET
npm install
npm run db:setup                # tabelle e dati di esempio
npm run dev                     # http://localhost:3000
```

In locale gli allegati vanno nella cartella `uploads/`. Il test completo del workflow (sportello,
assegnazione, lavorazione, validazione, supervisore, protocollo in uscita, report) si lancia con il server
avviato: `pip install playwright && EFFE_URL=http://localhost:3000 python3 test/e2e.py`
(su un database con i dati di esempio appena caricati).

## Com'è fatto

- `src/app/sportello`: l'area pubblica (invio in tre passi, avvisi, domande frequenti, ricerca).
- `src/app/backoffice`: accesso, documenti, workflow, protocollo, ricerca, report, amministrazione.
- `src/lib/dominio.ts`: stati, ruoli, priorità e regole del workflow, identiche a `common/core/core.php`.
- `src/lib/dati.ts`, `src/lib/protocollo.ts`, `src/lib/report.ts`: accesso al database, protocollazione, report.
- `db/schema.sql`, `db/seed.sql`, `db/demo.sql`: struttura e dati di esempio (convertiti dal dump della versione PHP).

Differenze rispetto alla versione PHP:

- password degli operatori sempre cifrate (bcrypt) e sessione firmata in un cookie;
- gli allegati si aprono solo da operatori collegati;
- le note e le risposte sono testo semplice (niente editor HTML);
- il numero di protocollo viene assegnato dentro una transazione, quindi due invii contemporanei non prendono lo stesso numero;
- il registro delle operazioni sta nella tabella `registro` invece che in un file.
