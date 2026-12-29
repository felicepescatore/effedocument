<!-- Applicazione:eFFe Document-->
<!-- Versione: 1.5.0.0 - Licenza GPL-->
<!-- Data Rilascio: 01 Novembre 2026 (prima versione: 02 Febbraio 2010)-->
<!-- Developer: ing. Felice Pescatore-->

<?php 
	function applySecurity($ruolo, $livelli_richiesti, $objCore)
	{
		if(!$objCore->isLogged())
		{
			echo"<script language=javascript>";
			echo"document.location.href='index.php?errore=true'";
			echo"</script>";
		}else{
			$autorizzato=false;
					
			for ($i=0; $i<count($livelli_richiesti); $i++)
				if ($livelli_richiesti[$i]==$ruolo) $autorizzato=true;

			if (!$autorizzato)			
			{
				echo"<script language=javascript>";
				echo"document.location.href='index.php?errore=true'";
				echo"</script>";
			}
		}
	}
	
	// Menu principale del backoffice: le voci dipendono dal ruolo dell'operatore
	// Voci del menu del backoffice, in base al ruolo: (id, pagina, etichetta, icona)
	function vociMenu($objCore, $ruolo){
		$voci = array();
		if ($ruolo==$objCore->getRuoloAmministratoreId()){
			$voci[] = array(1,  "service_amministratore.php", "Panoramica", "casa");
			$voci[] = array(11, "service_servizi.php", "Servizi", "strati");
			$voci[] = array(12, "service_uffici.php", "Uffici", "edificio");
			$voci[] = array(6,  "service_operatori.php", "Operatori", "persone");
			$voci[] = array(5,  "service_utenti.php", "Utenti", "persona");
			$voci[] = array(41, "service_extra.php?tipo=".$objCore->getExtraAvvisiId(), "Avvisi", "megafono");
			$voci[] = array(42, "service_extra.php?tipo=".$objCore->getExtraKnowledgebaseId(), "Domande frequenti", "domanda");
			$voci[] = array(4,  "service_configurazioni.php", "Configurazione", "ingranaggio");
		}
		if ($ruolo==$objCore->getRuoloResponsabileId() || $ruolo==$objCore->getRuoloCollaboratoreId() || $ruolo==$objCore->getRuoloProtocollatoreId() || $ruolo==$objCore->getRuoloSupervisoreId()){
			$voci[] = array(1, "service_pannello.php", "Documenti", "vassoio");
			$voci[] = array(2, "service_ricerca.php", "Ricerca", "cerca");
		}
		if ($ruolo==$objCore->getRuoloProtocollatoreId()){
			$voci[] = array(3,  "service_protocolla.php?tipo=0", "Protocollo in ingresso", "entrata");
			$voci[] = array(31, "service_protocolla.php?tipo=1", "Protocollo in uscita", "uscita");
		}
		if ($ruolo==$objCore->getRuoloVisualizzatoreReportId())
			$voci[] = array(1, "service_report.php", "Report", "grafico");
		return $voci;
	}

	// Menu principale del backoffice
	function createMenu($objCore, $selected, $ruolo){
		echo "<nav class=\"nav\" id=\"menu\" aria-label=\"Menu principale\"><ul>";
		foreach (vociMenu($objCore, $ruolo) as $v){
			$attuale = ($v[0]==$selected) ? " class=\"sel\"" : "";
			$aria = ($v[0]==$selected) ? " aria-current=\"page\"" : "";
			echo "<li".$attuale."><a href=\"../service/".$v[1]."\"".$aria.">".icona($v[3])."<span>".$v[2]."</span></a></li>";
		}
		echo "</ul></nav>";
	}

	// Titolo della pagina: quello impostato dalla pagina o, in mancanza, la voce di menu attiva
	function titoloPagina($objCore, $selected, $ruolo){
		foreach (vociMenu($objCore, $ruolo) as $v) if ($v[0]==$selected) return $v[2];
		return "";
	}

	// Pagina iniziale dell'operatore, in base al ruolo
	function paginaIniziale($objCore, $ruolo){
		if ($ruolo==$objCore->getRuoloAmministratoreId()) return "../service/service_amministratore.php";
		if ($ruolo==$objCore->getRuoloVisualizzatoreReportId()) return "../service/service_report.php";
		return "../service/service_pannello.php";
	}

?>