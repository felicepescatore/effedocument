<?php ob_start(); // buffer dell'output: header e sessione funzionano anche senza output_buffering nel php.ini ?><!DOCTYPE HTML PUBLIC "-//W3C//DTD HTML 4.01 Transitional//EN" "http://www.w3.org/TR/html4/loose.dtd">
<!-- Applicazione:eFFe Document-->
<!-- Versione: 1.5.0.0 - Licenza GPL-->
<!-- Data Rilascio: 01 Novembre 2026 (prima versione: 02 Febbraio 2010)-->
<!-- Developer: ing. Felice Pescatore-->

<?php
include("../../common/core/core.php");
include("../_include/adminconfig.php");

	$arr = array($objCore->getRuoloCollaboratoreId(),$objCore->getRuoloResponsabileId(),$objCore->getRuoloProtocollatoreId(),$objCore->getRuoloSupervisoreId());
	applySecurity($objCore->getLoggedOperatoreRole(), $arr, $objCore);
	
	$id=$_GET['id'];
	$id_servizio=$_GET['id_servizio'];
?>
<html>
<head>
<meta http-equiv="content-type" content="text/html;charset=ISO-8859-1">
<title>Dettagli</title>
<link href="../../common/css/effecss.css?v=1.5.0-8b874b" rel="stylesheet">
<meta name="viewport" content="width=device-width, initial-scale=1">
<script src="../../common/script/effe-ui.js?v=1.5.0-8b874b" defer></script>

</head>
 <body class="popup">
<main class="dettaglio">
<?php
	$array = (strlen($id)>0) ? $objCore->getDocument($id) : false;
	if (!$array) {
		echo "<p class=\"vuoto\">Documento non trovato.</p>";
	} else {
		$result_ass = $objCore->getDocumentAss($id);
		echo "<header class=\"dettaglio-testa\">".etichettaProtocollo($objCore->getProtocolloCompleto($array['id']), $objCore->getProtocolloIngressoUscita($array['id']));
		echo "<span class=\"sotto\">Protocollato il ".visualizzaDataEuro($array['data'])."</span></header>";
		echo "<h1 class=\"dettaglio-oggetto\">".htmlspecialchars($array['oggetto'], ENT_QUOTES, 'ISO-8859-1')."</h1>";
		echo "<dl class=\"riepilogo\">";
		echo "<dt>Pratica</dt><dd>".$objCore->getServizioNome($array['id_servizio'])." <span class=\"sotto\">".$objCore->getTipologiaNome($array['id_servizio'])."</span></dd>";
		echo "<dt>Priorit&agrave;</dt><dd><span class=\"prio prio-b-".(int)calcPriorita($array['data'])."\">".ucfirst($objCore->getPrioritaNome(calcPriorita($array['data'])))."</span></dd>";
		if ($array['data_invio'] != "" && $array['data_invio'] != "0000-00-00")
			echo "<dt>Inviato dall&rsquo;utente il</dt><dd>".visualizzaDataEuro($array['data_invio'])."</dd>";
		if ($array['allegato'] != "")
			echo "<dt>Allegato</dt><dd><a class=\"allegato\" href=\"../".getDocumentiUploadDir().$array['allegato']."\">".icona('graffetta')."<span>".$array['allegato']."</span></a></dd>";
		echo "</dl>";

		echo "<h2>Storico</h2><ol class=\"storico\">";
		while($array_ass=mysql_fetch_array($result_ass)){
			echo "<li><div class=\"storico-testa\"><span class=\"stato\">".$objCore->getStatoNome($array_ass['id_stato'])."</span>";
			echo "<span class=\"sotto\">".visualizzaDataEuro($array_ass['data']).", ".$objCore->getOperatoreNome($array_ass['id_operatore'])."</span></div>";
			if (trim(strip_tags($array_ass['nota'])) != "") echo "<div class=\"storico-nota\">".$array_ass['nota']."</div>";
			if ($array_ass['allegato'] != "")
				echo "<a class=\"allegato\" href=\"../".getDocumentiUploadDir().$array_ass['allegato']."\">".icona('graffetta')."<span>".$array_ass['allegato']."</span></a>";
			$risposta=$objCore->checkDocumentoRisposta($array_ass['id']);
			if ($risposta!=-1)
				echo " <a href=\"service_vedi_risposta.php?iddocument=".(int)$id."&idrisposta=".(int)$risposta['id']."\">".icona('busta','','ico-sm')." Vedi la risposta inviata</a>";
			echo "</li>";
		}
		echo "</ol>";
	}
?>
</main>
</body>
</html>