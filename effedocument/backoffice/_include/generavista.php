<!-- Applicazione:eFFe Document-->
<!-- Versione: 2.1.0.200-->
<!-- Data Rilascio: 02 Febbraio 2010-->
<!-- Developer: ing. Felice Pescatore-->

<?php
		$paginazione=30;
		if (isset($_GET['pagina'])) $pagina=$_GET['pagina'];
		else $pagina="";
		if ($pagina=="" || $pagina <1) $pagina=1;
		
		$inizio_visualizzazione = $paginazione*($pagina-1);

		$ruolo_vista = $objCore->getLoggedOperatoreRole();
		$mostra_operatore = ($ruolo_vista==$objCore->getRuoloResponsabileId()) || ($ruolo_vista==$objCore->getRuoloProtocollatoreId()) || ($ruolo_vista==$objCore->getRuoloSupervisoreId());
		$mostra_risposta = ($ruolo_vista != $objCore->getRuoloProtocollatoreId());

		echo "<tr>";
		echo "<td>Protocollo</td>";
		echo "<td>Data</td>";
		echo "<td>Pratica</td>";
		echo "<td>Stato</td>";
		echo "<td>Priorit&agrave;</td>";
		if ($mostra_operatore) echo "<td>Operatore</td>";
		echo "<td>Allegato</td>";
		echo "<td><span class=\"nascosto\">Azioni</span></td>";
		echo "</tr>";
		$righe_mostrate = 0;

		//Salto i record per la paginazione
		$iter=0;
		while($iter++<$inizio_visualizzazione && ($array=mysql_fetch_array($result)));

		$iter=0;
        while($iter++<$paginazione && (isset($result) && $result && $array=mysql_fetch_array($result))){//recupero lo stato
			//necessario perchè la funzione getDocumentOperatore() ritorna i valori della tabella document_ass
			if (($objCore->getLoggedOperatoreRole()==$objCore->getRuoloCollaboratoreId() || $objCore->getLoggedOperatoreRole()==$objCore->getRuoloSupervisoreId())){
				$array_doc = $objCore->getDocument($array['id_document']);
			} else $array_doc=$array;
			
			//calcolo la priorità del document
			$calc_priorita=calcPriorita($array_doc['data']);

			//verifico se l'utente ha selezionato ingresso/uscita e se il document attuale è corrispondente
			if (isset($ingressouscita) && $ingressouscita!="" && $ingressouscita!=-1 &&($ingressouscita!=$array_doc['protocollo_tipo'])) continue;
			
			//verifico se l'utente ha selezionato una priorita e se il document attuale è corrispondente
			if (isset($priorita) && $priorita!="" && $priorita!=-1 &&($calc_priorita!=$priorita)) continue;

			//verifico se l'utente ha selezionato una operatore è se il document attuale è corrispondente
			if (isset($operatore) && $operatore!="" && $operatore!=-1 && ($objCore->getDocumentAssId($array_doc['id'])!=$operatore)) continue;

			//verifico se l'utente ha selezionato una operatore è se il document attuale è corrispondente
			if (isset($_ricerca) && $_ricerca==true && ($objCore->getLoggedOperatoreRole()==$objCore->getRuoloCollaboratoreId()) && ($objCore->getDocumentAssId($array_doc['id'])!=$objCore->getLoggedOperatoreID())) continue;				

			//verifico se l'utente ha selezionato un servizio e se il document attuale è corrispondente
			if (isset($servizio) && $servizio!="" && $servizio!=-1 && ($objCore->getServizioId($array_doc['id'])!=$servizio)) continue;
				
			$array_statot = $objCore->getDocumentAss($array_doc['id']);
			$document_stato=$objCore->getStatoAttuale($array_doc['id']);
			$document_stato_nome=$objCore->getStatoAttualeNome($array_doc['id']);
			$document_stato_data=$objCore->getStatoAttualeData($array_doc['id']);
			$document_protocollo=$objCore->getProtocolloCompleto($array_doc['id']);
			$document_tipoprotocollo=$objCore->getProtocolloIngressoUscita($array_doc['id']);
			$document_data=$array_doc['data'];
			$document_tipologia=$objCore->getTipologiaNome($array_doc['id_servizio']);
			$document_workflow=$objCore->getDocumentWorkflow($array_doc['id']);
			$document_assegnatario_id=$objCore->getDocumentAssId($array_doc['id']);
			$document_assegnatario_nome=$objCore->getDocumentAssNome($array_doc['id']);
			$document_servizio=$objCore->getServizioNome($array_doc['id_servizio']);
			$utente=$objCore->getUtente($array_doc['id_utente']);

			// riga colorata in base alla priorita'; i documenti chiusi sono in grigio
			$classe_riga = "prio-".(int)$calc_priorita;
			if($document_stato==$objCore->getStatoFinale()) $classe_riga = "chiuso";
			echo "<tr class=\"".$classe_riga."\">";
			$righe_mostrate++;

			// protocollo con ingresso/uscita
			echo "<td>".etichettaProtocollo($document_protocollo, $document_tipoprotocollo)."</td>";
			echo "<td>".visualizzaDataEuro($document_data)."</td>";

			// pratica: servizio e tipologia
			echo "<td class=\"col-pratica\"><strong>".$document_servizio."</strong><span class=\"sotto\">".$document_tipologia;
			if ((($ruolo_vista == $objCore->getRuoloResponsabileId()) && ($document_stato==$objCore->getStatoAssegnato() && ($document_assegnatario_id == $objCore->getLoggedOperatoreID()))) || (($ruolo_vista == $objCore->getRuoloProtocollatoreId()) && ($document_stato==$objCore->getStatoIniziale())))
				echo " <a class=\"cambia\" onclick=\"return(confirm('Vuoi assegnare il documento a un altro servizio?'))\" href=\"../modifica/modifica_document_servizio.php?id=".$array_doc['id']."&id_servizio=".$array_doc['id_servizio']."\">Cambia</a>";
			echo "</span></td>";

			// stato
			echo "<td class=\"col-stato\"><span class=\"stato\">".$document_stato_nome."</span>";
			if ($objCore->canModifyStato($document_workflow, $document_assegnatario_id,$document_stato_nome))
				echo " <a class=\"cambia\" href=\"../modifica/modifica_stato.php?id=".$array_doc['id']."&id_stato=".$document_stato."\">Avanza</a>";
			echo "<span class=\"sotto\">dal ".visualizzaDataEuro($document_stato_data)."</span></td>";

			echo "<td><span class=\"prio prio-b-".(int)$calc_priorita."\">".ucfirst($objCore->getPrioritaNome($calc_priorita))."</span></td>";

			if ($mostra_operatore){
				echo "<td>".$document_assegnatario_nome;
				if ($document_assegnatario_id==$objCore->getLoggedOperatoreId() && $document_stato<=$objCore->getStatoAssegnato())
					echo " <a class=\"cambia\" onclick=\"return(confirm('Vuoi assegnare il documento a un altro operatore?'))\" href=\"../modifica/modifica_assegnatario.php?id=".$array_doc['id']."&id_servizio=".$array_doc['id_servizio']."\">Cambia</a>";
				echo "</td>";
			}

			if ($array_doc['allegato'] != "")
				echo "<td><a class=\"allegato\" href=\"../".getDocumentiUploadDir().$array_doc['allegato']."\" title=\"".$array_doc['allegato']."\">".icona('graffetta')."<span>".$array_doc['allegato']."</span></a></td>";
			else
				echo "<td><span class=\"sotto\">nessuno</span></td>";

			// azioni
			echo "<td><span class=\"azioni-riga\">";
			echo "<a class=\"azione-ico\" title=\"Dettagli\" href=\"javascript:apri('dettagli','service_vedi_document.php?id=".$array_doc['id']."&id_servizio=".$array_doc['id_servizio']."',560,640);\">".icona('occhio','Dettagli')."</a>";
			echo "<a class=\"azione-ico\" title=\"Codice a barre\" href=\"javascript:apri('protocollo','../../common/barcode/make.php?protocollo=".$objCore->getProtocolloNumerico($document_protocollo)."',500,600)\">".icona('codice-barre','Codice a barre')."</a>";
			if ($mostra_risposta){
				if (($objCore->getStatoAttuale($array_doc['id'])==$objCore->getStatoValidato() && $document_workflow==0) || ($objCore->getStatoAttuale($array_doc['id'])==$objCore->getStatoAutorizzato() && $document_workflow==1))
					echo "<a class=\"azione-ico\" title=\"Rispondi\" href=\"../service/service_invia_risposta.php?id=".$array_doc['id']."\">".icona('busta','Rispondi')."</a>";
				else
					echo "<span class=\"non-disponibile\" title=\"La risposta si invia quando il documento &egrave; validato\">".icona('busta')."</span>";
			}
			echo "</span></td>";
            echo "</tr>";
        }

	if ($righe_mostrate==0){
		$colonne = 7 + ($mostra_operatore ? 1 : 0);
		echo "<tr><td colspan=\"".$colonne."\"><p class=\"vuoto\">Nessun documento da mostrare con questi filtri.</p></td></tr>";
	}

	//Pagine precedente e successiva
	$pagina_base = basename($_SERVER['PHP_SELF']);
	if ($inizio_visualizzazione != 0 || $iter > $paginazione){
		echo "</table><div class=\"paginazione\">";
		if ($inizio_visualizzazione != 0)
			echo "<a class=\"bottone secondario\" href=\"".$pagina_base."?pagina=".($pagina-1)."\">".icona('freccia-sinistra')."Precedenti</a>";
		if ($iter > $paginazione)
			echo "<a class=\"bottone secondario\" href=\"".$pagina_base."?pagina=".($pagina+1)."\">Successivi".icona('freccia-destra')."</a>";
		echo "</div><table class=\"nascosto\">";
	}
    ?>