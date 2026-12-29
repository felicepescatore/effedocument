-- eFFe Document 2 - schema PostgreSQL
-- Eseguito da "npm run db:setup" alla compilazione e, se serve, alla prima richiesta.

CREATE TABLE IF NOT EXISTS configurazione (
  id              integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  ente            varchar(80)  NOT NULL DEFAULT '',
  ente_sigla      varchar(4)   NOT NULL DEFAULT '',
  -- minuti senza attivita' dopo cui la sessione di un operatore scade
  scadenza_minuti integer      NOT NULL DEFAULT 30,
  -- casella da cui partono le email (le variabili SMTP_* restano come alternativa)
  smtp_host       varchar(200) NOT NULL DEFAULT '',
  smtp_porta      integer      NOT NULL DEFAULT 587,
  smtp_tls        boolean      NOT NULL DEFAULT false,
  smtp_utente     varchar(200) NOT NULL DEFAULT '',
  smtp_password   varchar(300) NOT NULL DEFAULT '',
  email_mittente  varchar(200) NOT NULL DEFAULT '',
  -- modalita' demo: dati di esempio ripristinati ogni notte, operatori di prova protetti, nessuna email
  demo            boolean      NOT NULL DEFAULT false,
  demo_ripristino timestamptz,
  -- con la demo attiva il registro delle operazioni tiene solo le righe piu' recenti
  demo_registro   integer      NOT NULL DEFAULT 1000
);
ALTER TABLE configurazione ADD COLUMN IF NOT EXISTS demo_registro integer NOT NULL DEFAULT 1000;

-- Le tipologie sono i servizi senza padre (id_padre NULL); i servizi veri e propri
-- hanno come padre una tipologia. Il workflow (0 semplice, 1 avanzato) e' della tipologia.
CREATE TABLE IF NOT EXISTS servizi (
  id         serial PRIMARY KEY,
  abilitato  boolean      NOT NULL DEFAULT true,
  nome       varchar(80)  NOT NULL,
  workflow   smallint     NOT NULL DEFAULT 0 CHECK (workflow IN (0, 1)),
  id_padre   integer      REFERENCES servizi(id)
);

-- ruolo: 0 amministratore, 1 responsabile servizio, 2 collaboratore servizio,
--        3 protocollatore, 5 supervisore (il 4 non si usa)
CREATE TABLE IF NOT EXISTS operatori (
  id         serial PRIMARY KEY,
  ruolo      smallint     NOT NULL CHECK (ruolo IN (0, 1, 2, 3, 5)),
  abilitato  boolean      NOT NULL DEFAULT true,
  nome       varchar(60)  NOT NULL DEFAULT '',
  cognome    varchar(60)  NOT NULL DEFAULT '',
  email      varchar(120) NOT NULL DEFAULT '',
  login      varchar(40)  NOT NULL UNIQUE,
  password   varchar(255) NOT NULL DEFAULT '',
  -- password temporanea impostata dall'amministratore: va cambiata al primo accesso
  cambio_password boolean NOT NULL DEFAULT false,
  creato     timestamptz  NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS servizi_operatori (
  id_servizio  integer NOT NULL REFERENCES servizi(id) ON DELETE CASCADE,
  id_operatore integer NOT NULL REFERENCES operatori(id) ON DELETE CASCADE,
  PRIMARY KEY (id_servizio, id_operatore)
);

-- Chi ha inviato almeno un documento (utenti, organizzazioni)
CREATE TABLE IF NOT EXISTS utenti (
  id       serial PRIMARY KEY,
  nome     varchar(80)  NOT NULL DEFAULT '',
  cognome  varchar(80)  NOT NULL DEFAULT '',
  email    varchar(120) NOT NULL UNIQUE,
  telefono varchar(30)  NOT NULL DEFAULT ''
);

-- protocollo_tipo: 0 ingresso, 1 uscita. modalita_ricezione: 0 web, 1 e-mail,
-- 2 PEC, 3 posta ordinaria, 4 posta raccomandata.
-- Il numero di protocollo e' unico per ingresso e uscita e riparte da 1 ogni anno.
CREATE TABLE IF NOT EXISTS documenti (
  id                 serial PRIMARY KEY,
  id_servizio        integer      NOT NULL REFERENCES servizi(id),
  id_utente          integer      REFERENCES utenti(id),
  protocollo_tipo    smallint     NOT NULL CHECK (protocollo_tipo IN (0, 1)),
  protocollo         integer      NOT NULL,
  modalita_ricezione smallint     NOT NULL DEFAULT 0,
  protocollo_esterno varchar(40)  NOT NULL DEFAULT '',
  data_invio         date,
  oggetto            text         NOT NULL,
  allegato           varchar(300) NOT NULL DEFAULT '',
  data               date         NOT NULL DEFAULT CURRENT_DATE
);
-- il vincolo della numerazione separata per ingresso e uscita impedirebbe di ripartire da 1 a gennaio
ALTER TABLE documenti DROP CONSTRAINT IF EXISTS documenti_protocollo_tipo_protocollo_key;
DO $$ BEGIN
  CREATE UNIQUE INDEX IF NOT EXISTS documenti_protocollo_anno ON documenti ((extract(year from data)), protocollo);
EXCEPTION WHEN unique_violation THEN NULL; -- numeri doppi di prima della numerazione unica: si crea quando spariscono
END $$;

-- Ogni passaggio di stato o di mano e' una riga: l'ultima e' lo stato attuale.
-- stato: 0 assegnazione, 1 assegnato, 2 lavorazione, 3 predisposto,
--        4 validato, 5 autorizzato, 6 evaso
CREATE TABLE IF NOT EXISTS assegnazioni (
  id           serial PRIMARY KEY,
  id_documento integer      NOT NULL REFERENCES documenti(id) ON DELETE CASCADE,
  id_operatore integer      REFERENCES operatori(id),
  stato        smallint     NOT NULL CHECK (stato BETWEEN 0 AND 6),
  nota         text         NOT NULL DEFAULT '',
  allegato     varchar(300) NOT NULL DEFAULT '',
  data         date         NOT NULL DEFAULT CURRENT_DATE,
  creato       timestamptz  NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS assegnazioni_documento ON assegnazioni (id_documento, id DESC);

-- Risposta preparata dal collaboratore (stato predisposto) ed eventuale nota del responsabile
CREATE TABLE IF NOT EXISTS risposte (
  id                serial PRIMARY KEY,
  id_documento      integer      NOT NULL REFERENCES documenti(id) ON DELETE CASCADE,
  id_assegnazione   integer      NOT NULL REFERENCES assegnazioni(id) ON DELETE CASCADE,
  testo             text         NOT NULL DEFAULT '',
  allegato          varchar(300) NOT NULL DEFAULT '',
  data_risposta     date         NOT NULL DEFAULT CURRENT_DATE,
  nota_responsabile text         NOT NULL DEFAULT '',
  data_nota         date,
  inviata           timestamptz
);

-- tipo: 0 avviso, 1 domanda frequente
CREATE TABLE IF NOT EXISTS extra (
  id          serial PRIMARY KEY,
  tipo        smallint     NOT NULL CHECK (tipo IN (0, 1)),
  id_servizio integer      REFERENCES servizi(id),
  abilitato   boolean      NOT NULL DEFAULT true,
  titolo      varchar(200) NOT NULL,
  breve       varchar(200) NOT NULL DEFAULT '',
  testo       text         NOT NULL DEFAULT '',
  data        date         NOT NULL DEFAULT CURRENT_DATE
);

-- Registro delle operazioni (sostituisce il file di log)
CREATE TABLE IF NOT EXISTS registro (
  id           serial PRIMARY KEY,
  quando       timestamptz NOT NULL DEFAULT now(),
  id_operatore integer,
  testo        text NOT NULL
);

-- Sessioni degli operatori: nel cookie c'e' un segreto casuale, qui solo la sua impronta SHA-256
CREATE TABLE IF NOT EXISTS sessioni (
  hash         text PRIMARY KEY,
  id_operatore integer NOT NULL REFERENCES operatori(id) ON DELETE CASCADE,
  scade        timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS sessioni_operatore ON sessioni (id_operatore);

-- Tentativi per limitare accessi e codici sbagliati (10 ogni 15 minuti per indirizzo di rete)
CREATE TABLE IF NOT EXISTS tentativi (
  soggetto text NOT NULL,
  quando   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS tentativi_soggetto ON tentativi (soggetto, quando);

-- Codice per creare il primo amministratore. Una riga sola, scritta dal sito e mai mostrata:
-- lo legge solo chi gestisce il database (su Vercel: Storage, il database, tabella codice_proprietario).
CREATE TABLE IF NOT EXISTS public.codice_proprietario (
  una         boolean PRIMARY KEY DEFAULT true CHECK (una),
  codice      text NOT NULL,
  valido_fino timestamptz NOT NULL
);

-- Righe create dal caricamento dei dati di esempio, per poterle togliere con un clic
CREATE TABLE IF NOT EXISTS dati_esempio (
  tabella text    NOT NULL,
  id      integer NOT NULL,
  PRIMARY KEY (tabella, id)
);
