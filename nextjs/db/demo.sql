-- eFFe Document 2 - qualche dato in piu' per provare tutti i ruoli e i due workflow.
-- Operatori di prova: mario/mario (collaboratore), anna/anna (supervisore).
BEGIN;
INSERT INTO operatori (id, ruolo, abilitato, nome, cognome, email, login, password) VALUES
  (5, 2, true, 'Mario', 'Rossi', 'mario@example.com', 'mario', '$2b$10$Xvjn6MUPvTeyuK.SXecJJeuL8jJRHcvVNtKytnhbxnuCgUve33.dK'),
  (6, 5, true, 'Anna', 'Bianchi', 'anna@example.com', 'anna', '$2b$10$.nM0tWR9Xas4uNt5zxdvEeRZ2tE4ToPstqHaNEDnq0mfMotl7xOMm')
ON CONFLICT (id) DO NOTHING;
INSERT INTO servizi (id, id_ufficio, abilitato, nome, workflow, id_padre) VALUES
  (5, 2, true, 'Tributi', 1, NULL),
  (6, 2, true, 'Rimborso TARI', 0, 5)
ON CONFLICT (id) DO NOTHING;
INSERT INTO servizi_operatori (id_servizio, id_operatore) VALUES (3, 5), (6, 4), (6, 5), (6, 6) ON CONFLICT DO NOTHING;
SELECT setval(pg_get_serial_sequence('operatori','id'), (SELECT MAX(id) FROM operatori));
SELECT setval(pg_get_serial_sequence('servizi','id'), (SELECT MAX(id) FROM servizi));

-- documenti recenti, con eta' e stati diversi
DO $$
DECLARE
  r record; nuovo int; doc int; ut int;
BEGIN
  FOR r IN SELECT * FROM (VALUES
    ('Giulia','Esposito','giulia.esposito@example.com',3,'Richiesta di accesso agli atti della pratica edilizia di via Roma 12',1,1,4),
    ('Luca','Ferri','luca.ferri@example.com',3,'Comunicazione di inizio lavori per manutenzione straordinaria',8,2,5),
    ('Sara','Conti','sara.conti@example.com',6,'Chiedo il rimborso della TARI 2025 versata due volte',3,3,4),
    ('Paolo','Greco','paolo.greco@example.com',6,'Richiesta di rimborso per cessata occupazione dell''immobile',12,4,4),
    ('Marta','Galli','marta.galli@example.com',3,'Integrazione documentale alla SCIA presentata a novembre',2,0,0)
  ) AS t(nome, cognome, email, servizio, oggetto, giorni, stato, assegnatario)
  LOOP
    INSERT INTO utenti (nome, cognome, email) VALUES (r.nome, r.cognome, r.email) ON CONFLICT (email) DO UPDATE SET nome = EXCLUDED.nome RETURNING id INTO ut;
    SELECT COALESCE(MAX(protocollo),0)+1 INTO nuovo FROM documenti WHERE protocollo_tipo = 0;
    INSERT INTO documenti (id_ufficio, id_servizio, id_utente, protocollo_tipo, protocollo, modalita_ricezione, oggetto, data)
      VALUES ((SELECT id_ufficio FROM servizi WHERE id = r.servizio), r.servizio, ut, 0, nuovo, (nuovo % 3), r.oggetto, current_date - r.giorni)
      RETURNING id INTO doc;
    INSERT INTO assegnazioni (id_documento, id_operatore, stato, data) VALUES (doc, NULLIF(4, 4 * (r.stato = 0)::int), LEAST(r.stato, 1), current_date - r.giorni);
    IF r.stato >= 2 THEN
      INSERT INTO assegnazioni (id_documento, id_operatore, stato, data) VALUES (doc, 5, 2, current_date - r.giorni + 1);
    END IF;
    IF r.stato >= 3 THEN
      INSERT INTO assegnazioni (id_documento, id_operatore, stato, data) VALUES (doc, 4, 3, current_date - r.giorni + 2);
      INSERT INTO risposte (id_documento, id_assegnazione, testo, data_risposta)
        VALUES (doc, currval(pg_get_serial_sequence('assegnazioni','id')), 'Gentile ' || r.nome || ', la sua richiesta e'' stata accolta. Trova in allegato il riepilogo.', current_date - r.giorni + 2);
    END IF;
    IF r.stato >= 4 THEN
      INSERT INTO assegnazioni (id_documento, id_operatore, stato, data) VALUES (doc, 6, 4, current_date - r.giorni + 3);
    END IF;
  END LOOP;
END $$;
COMMIT;
