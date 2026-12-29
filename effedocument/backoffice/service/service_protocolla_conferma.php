<?php ob_start(); // buffer dell'output: header e sessione funzionano anche senza output_buffering nel php.ini ?><!DOCTYPE HTML PUBLIC "-//W3C//DTD HTML 4.01 Transitional//EN" "http://www.w3.org/TR/html4/loose.dtd">
<!-- Applicazione:eFFe Document-->
<!-- Versione: 1.5.0.0 - Licenza GPL-->
<!-- Data Rilascio: 01 Novembre 2026 (prima versione: 02 Febbraio 2010)-->
<!-- Developer: ing. Felice Pescatore-->

<?php
include("../../common/core/core.php");
include("../_include/adminconfig.php");

$arr = array($objCore->getRuoloProtocollatoreId());
applySecurity($objCore->getLoggedOperatoreRole(), $arr, $objCore);

if (isset($_GET['tipo'])) $tipo=$_GET['tipo'];
else $tipo=0;
?>
<script language="JavaScript" src="../../common/script/effescript.js"></script>  
<html>
<head>
<meta http-equiv="content-type" content="text/html;charset=ISO-8859-1">
<title>Amministrazione effedocument</title>
<link href="../../common/css/effecss.css?v=1.5.0-8b874b" rel="stylesheet">
<meta name="viewport" content="width=device-width, initial-scale=1">
<script src="../../common/script/effe-ui.js?v=1.5.0-8b874b" defer></script>
 
</head>
<body>
<div id="page">
<?php $menuSelezionato=3; include("../_include/bonav.php"); ?>
<div id="spazio" style="padding:7px;font-size:14px;"></div>          
<div align="center">                
  <div class="row"><fieldset>
 
    
    <p></p>
    <p>
      <?php
    if($_POST['op']=="ins"){
		//cattura i dati dal modulo
		$id_servizio =$_POST['servizio'];
		$id_ufficio=$_POST['ufficio'];
		$id_modalita_ricezione=$_POST['idx_modalita_ricezione'];
		if (isset($_POST['numero_protocollo_esterno'])) $protocollo_esterno=$_POST['numero_protocollo_esterno'];
		else $protocollo_esterno="";
		if (isset($_POST['data_invio'])) $data_invio=$_POST['data_invio'];		
		else $data_invio="";
		
		$cognome_ragionesociale=checkText($_POST['cognome']);
		$nome_ragionesociale=checkText($_POST['nome']);
		$telefono=$_POST['telefono'];
		$email=$_POST['email'];
		
		$oggetto =checkText($_POST['oggetto']);
		$data_protocollo= date("j/n/Y");


		//Calcolo il nuovo protocollo
		$nuovo_protocollo=$objCore->creaNuovoProtocollo($tipo);

		//Aggiungo il richiedente nel DB se non presente
		if (!$objCore->isInDatabase($email))
			!$objCore->insertUtenti($nome_ragionesociale, $cognome_ragionesociale, $email, $telefono);
		
		//Recupero l'id dell'utente
		$id_utente = $objCore->getUtenteId($email);

		//Ricavo il nome del file
		if ($_FILES['file1']['name'] !="")
			$nome_file=nomeFileSicuro($objCore->getNuovoProtocolloCompletoUfficio($nuovo_protocollo,$id_ufficio)."_".$_FILES['file1']['name']);
		else $nome_file="";
		
		//Eseguo l'upload dell'eventuale file inserito
		$allegato_non_caricato=false;
		if ($nome_file!="" && !upload($_FILES['file1'], "../".getDocumentiUploadDir(),$nome_file)) { $nome_file=""; $allegato_non_caricato=true; }
		
		//Inserisco la richiesta
		$ultimoid = $objCore->insertDocument($id_ufficio, $id_servizio, $id_utente, $tipo, $nuovo_protocollo, $id_modalita_ricezione, $protocollo_esterno, $data_invio, $oggetto, $nome_file, $data_protocollo);

		
		if($ultimoid){
			//assegno il document all'utente responsabile d'area
			$utente_assegnatario =  $objCore->getResponsabileServizio($id_servizio, $id_ufficio);
			
			if ($utente_assegnatario!=-1)
				$result_insert = $objCore->insertDocumentAssegnatario ($ultimoid,$utente_assegnatario,$objCore->getStatoAssegnato(),'','', $data_protocollo);
			else
				$result_insert = $objCore->insertDocumentAssegnatario ($ultimoid,$utente_assegnatario,$objCore->getStatoIniziale(),'','', $data_protocollo);			

			$protocollo_completo = $objCore->getProtocolloCompleto($ultimoid);
			$link_barcode = "javascript:apri('protocollo','../../common/barcode/make.php?protocollo=".$objCore->getProtocolloNumerico($protocollo_completo)."',500,600)";
			echo "<div class=\"conferma\">";
			echo "<div class=\"messaggio messaggio-ok\">".icona('ok')."<span>Documento protocollato.</span></div>";
			echo etichettaProtocollo($protocollo_completo, $objCore->getProtocolloIngressoUscita($ultimoid), 'prot-grande');
			if (!empty($allegato_non_caricato))
				echo "<div class=\"messaggio messaggio-errore\">".icona('avviso')."<span>Il documento &egrave; stato protocollato, ma l&rsquo;allegato non &egrave; stato caricato. Controlla che il file non superi i 3 MB.</span></div>";
			echo "<div class=\"conferma-azioni\"><a class=\"bottone\" href=\"".$link_barcode."\">".icona('codice-barre')."Stampa il codice a barre</a>";
			echo "<a class=\"bottone secondario\" href=\"service_protocolla.php?tipo=".(int)$tipo."\">".icona('piu')."Protocolla un altro documento</a>";
			echo "<a class=\"bottone secondario\" href=\"service_pannello.php\">Vai ai documenti</a></div>";
			echo "</div>";
		}else{
			echo "<div class=\"messaggio messaggio-errore\">".icona('avviso')."<span>Il documento non &egrave; stato registrato. Controlla i dati e riprova.</span></div>";
		}

	}
	?>
    </p>

  </fieldset>
 </p>
    
    </fieldset>
                <div class="row"><br></div>        </div>
<?php include("../_include/bofooter.php"); ?>
</div>
</body>
</html>