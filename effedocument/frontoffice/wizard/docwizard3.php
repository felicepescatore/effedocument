<?php ob_start(); // buffer dell'output: header e sessione funzionano anche senza output_buffering nel php.ini ?><!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Strict//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-strict.dtd">
<html xmlns="http://www.w3.org/1999/xhtml">
<?php
include("../../common/core/core.php");

?>
<head>
	<meta http-equiv="Content-Type" content="text/html; charset=utf-8" /> 
	<title>EffE Document - DocWizard 3</title>
	<script language="JavaScript" src="../../common/script/ts_picker.js"></script>
	<script src="../../common/script/validation.js" language="JavaScript"></script>
	<script src="../../common/script/effescript.js" language="JavaScript"></script>
	<link rel="stylesheet" type="text/css" media="all" href="../../common/css/effecss.css?v=1.5.0-8b874b" />
<meta name="viewport" content="width=device-width, initial-scale=1">
<script src="../../common/script/effe-ui.js?v=1.5.0-8b874b" defer></script>    
</head>
<body>
<?php $level=2 ?>
<?php include("../include/foheader.php"); ?>
<main id="wrapper" class="fo-main">
  <?php echo passiGuida(3); ?>
  <div class="scheda-guida conferma">
<?php
	$ultimoid = false;
    if(isset($_POST['op']) && $_POST['op']=="ins"){
		//cattura i dati dal modulo
		$id_servizio =$_POST['id_servizio'];
		$id_ufficio=$_POST['id_ufficio'];

		$cognome=checkText($_POST['cognome']);
		$nome=checkText($_POST['nome']);
		$telefono=$_POST['telefono'];
		$email=$_POST['email'];

		$oggetto =checkText($_POST['oggetto']);
		$data_protocollazione= date("j/n/Y");

		//Calcolo il nuovo protocollo: una richiesta dal sito entra nel registro in ingresso (tipo 0).
		//Fino alla 1.5.0 veniva registrata come protocollo in uscita (tipo 1).
		$protocollo_ingresso=0;
		$nuovo_protocollo=$objCore->creaNuovoProtocollo($protocollo_ingresso);

		//Aggiungo il richiedente nel DB se non presente
		if (!$objCore->isInDatabase($email))
			$objCore->insertUtenti($nome, $cognome, $email, $telefono);

		//Recupero l'id dell'utente
		$id_utente = $objCore->getUtenteId($email);

		//Ricavo il nome del file
		if ($_FILES['file1']['name'] !="")
			$nome_file=nomeFileSicuro($objCore->getNuovoProtocolloCompletoUfficio($nuovo_protocollo,$id_ufficio)."_".$_FILES['file1']['name']);
		else $nome_file="";

		//Eseguo l'upload dell'eventuale file: se non riesce, la richiesta viene registrata senza allegato
		$allegato_non_caricato=false;
		if ($nome_file!="" && !upload($_FILES['file1'],  "../".getDocumentiUploadDir(),$nome_file)) { $nome_file=""; $allegato_non_caricato=true; }

		//Inserisco la richiesta
		$ultimoid = $objCore->insertDocument($id_ufficio, $id_servizio, $id_utente, $protocollo_ingresso, $nuovo_protocollo, 0, '', '', $oggetto, $nome_file, $data_protocollazione);
	}

	if ($ultimoid){
		//assegno il document all'utente responsabile d'area
		$utente_assegnatario = $objCore->getResponsabileServizio($id_servizio);
		if ($utente_assegnatario!=-1)
			$objCore->insertDocumentAssegnatario($ultimoid,$utente_assegnatario,$objCore->getStatoAssegnato(),'','', $data_protocollazione);
		else
			$objCore->insertDocumentAssegnatario($ultimoid,$utente_assegnatario,$objCore->getStatoIniziale(),'','', $data_protocollazione);

		$protocollo_completo = $objCore->getProtocolloCompleto($ultimoid);
		$link_barcode = "javascript:apri('protocollo','../../common/barcode/make.php?protocollo=".$objCore->getProtocolloNumerico($protocollo_completo)."',500,600)";
		echo "<h1>Richiesta registrata</h1>";
		echo "<p>Questo &egrave; il numero di protocollo della tua richiesta. Annotalo: ti servir&agrave; per seguirla con l&rsquo;ufficio.</p>";
		echo etichettaProtocollo($protocollo_completo, null, 'prot-grande');
		if (!empty($allegato_non_caricato))
			echo "<div class=\"messaggio messaggio-errore\">".icona('avviso')."<span>La richiesta &egrave; stata registrata, ma l&rsquo;allegato non &egrave; stato caricato. Controlla che il file non superi i 3 MB e invialo di nuovo con una nuova richiesta.</span></div>";
		echo "<div class=\"conferma-azioni\">";
		echo "<a class=\"bottone\" href=\"".$link_barcode."\">".icona('codice-barre')."Stampa il codice a barre</a>";
		echo "<a class=\"bottone secondario\" href=\"../index.php\">Torna allo sportello</a>";
		echo "</div>";
	} else {
		echo "<h1>Richiesta non registrata</h1>";
		echo "<div class=\"messaggio messaggio-errore\">".icona('avviso')."<span>Non &egrave; stato possibile registrare la richiesta. Riprova tra qualche minuto o contatta l&rsquo;ufficio per telefono.</span></div>";
		echo "<div class=\"conferma-azioni\"><a class=\"bottone\" href=\"docwizard1.php\">Ricomincia</a></div>";
	}
?>
  </div>
</main>
<?php include("../include/folfooter.php"); ?>
</body>
</html>
