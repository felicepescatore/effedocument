<?php ob_start(); // buffer dell'output: header e sessione funzionano anche senza output_buffering nel php.ini ?><!DOCTYPE HTML PUBLIC "-//W3C//DTD HTML 4.01 Transitional//EN" "http://www.w3.org/TR/html4/loose.dtd">
<!-- Applicazione:eFFe Document-->
<!-- Versione: 1.5.0.0 - Licenza GPL-->
<!-- Data Rilascio: 01 Novembre 2026 (prima versione: 02 Febbraio 2010)-->
<!-- Developer: ing. Felice Pescatore-->

<?php
include ("../../common/core/core.php");
include("../_include/adminconfig.php");

	$arr = array($objCore->getRuoloCollaboratoreId(),$objCore->getRuoloResponsabileId(),$objCore->getRuoloProtocollatoreId(), $objCore->getRuoloSupervisoreId());
	applySecurity($objCore->getLoggedOperatoreRole(), $arr, $objCore);

	if (isset($_GET['ingressouscita'])) $ingressouscita=$_GET['ingressouscita'];
	else $ingressouscita="";
	if (isset($_GET['tipologia'])) $tipologia=$_GET['tipologia'];
	else $tipologia="";
	if (isset($_GET['servizio'])) $servizio=$_GET['servizio'];
	else $servizio="";
	if (isset($_GET['priorita'])) $priorita=$_GET['priorita'];
	else $priorita="";
	if (isset($_GET['operatore'])) $operatore=$_GET['operatore'];
	else $operatore="";
	
?>

<html>
<head>
<meta http-equiv="content-type" content="text/html;charset=ISO-8859-1">
<title>Amministrazione effedocument</title>
<link href="../../common/css/effecss.css?v=1.5.0-8b874b" rel="stylesheet">
<meta name="viewport" content="width=device-width, initial-scale=1">
<script src="../../common/script/effe-ui.js?v=1.5.0-8b874b" defer></script>

<script language="JavaScript" src="../../common/script/effescript.js"></script>  
   <script language="JavaScript">
  function invia_ingressouscita(){
	document.location.href = "service_pannello.php?ingressouscita="+document.filter.ingressouscita.value;
   	}
	function invia_priorita(){
	document.location.href = "service_pannello.php?priorita="+document.filter.priorita.value;
   	}
   function invia_operatore(){
	document.location.href = "service_pannello.php?operatore="+document.filter.operatore.value;
   	}
  function invia_tipologia(){
	document.location.href = "service_pannello.php?tipologia="+document.filter.tipologia.value;
   	}
   function invia_servizio(){
	document.location.href = "service_pannello.php?tipologia="+document.filter.tipologia.value+"&servizio="+document.filter.servizio.value;
   	}
  </script>
   <style type="text/css">
<!--
.Stile2 {
	color: #999999;
	font-style: italic;
}
-->
   </style>
</head>
<body>
<div id="page">
<?php $menuSelezionato=1; include("../_include/bonav.php"); ?>  
<div id="spazio" style="padding:7px;font-size:14px;"></div>
<div align="center">
    <div class="row">
    <fieldset>
    <legend>Documenti di competenza</legend>
    <form name="filter" id="filter" class="filtri">
      <?php echo icona('filtro'); ?>
      <label class="nascosto" for="ingressouscita">Ingresso o uscita</label>
      <select name="ingressouscita" id="ingressouscita" onChange="invia_ingressouscita()">
        <option value="-1">Ingresso e uscita</option>
        <option value="0" <?php if (isset($ingressouscita) && $ingressouscita!=='' && $ingressouscita==0) echo "selected" ?>>Solo ingresso</option>
        <option value="1" <?php if (isset($ingressouscita) && $ingressouscita==1) echo "selected" ?>>Solo uscita</option>
      </select>
<?php if ($objCore->getLoggedOperatoreRole()==$objCore->getRuoloProtocollatoreId()) { ?>
      <label class="nascosto" for="tipologia">Tipologia</label>
      <select name="tipologia" id="tipologia" onChange="invia_tipologia()">
        <option value="-1">Tutte le tipologie</option>
<?php
	$dati=$objCore->getTipologieAttive();
	while($array=mysql_fetch_array($dati)){
		echo "<option value=\"".$array['id']."\"".((isset($tipologia) && $array['id']==$tipologia) ? " selected" : "").">".$array['nome']."</option>";
	}
?>
      </select>
<?php if (!empty($tipologia)) { ?>
      <label class="nascosto" for="servizio">Servizio</label>
      <select name="servizio" id="servizio" onChange="invia_servizio()">
        <option value="-1">Tutti i servizi</option>
<?php
	$dati=$objCore->getServiziAttivi($tipologia);
	while($array=mysql_fetch_array($dati)){
		echo "<option value=\"".$array['id']."\"".((isset($servizio) && $array['id']==$servizio) ? " selected" : "").">".$array['nome']."</option>";
	}
?>
      </select>
<?php } ?>
<?php } ?>
      <label class="nascosto" for="priorita">Priorit&agrave;</label>
      <select name="priorita" id="priorita" onChange="invia_priorita()">
        <option value="-1">Tutte le priorit&agrave;</option>
<?php
	$array_priorita=$objCore->getListaPriorita();
	$num_priorita=count($array_priorita);
	for($i=0; $i<$num_priorita; $i++){
		echo "<option value=\"$i\"".((isset($priorita) && $priorita!=='' && $i==$priorita) ? " selected" : "").">".ucfirst($array_priorita[$i])."</option>";
	}
?>
      </select>
<?php if (($objCore->getLoggedOperatoreRole()==$objCore->getRuoloResponsabileId()) || ($objCore->getLoggedOperatoreRole()==$objCore->getRuoloProtocollatoreId())) { ?>
      <label class="nascosto" for="operatore">Operatore</label>
      <select name="operatore" id="operatore" onChange="invia_operatore()">
        <option value="-1">Tutti gli operatori</option>
<?php
	if ($objCore->getLoggedOperatoreRole()==$objCore->getRuoloResponsabileId()) $result="";
	else $result = $objCore->getOperatori();
	while($array=mysql_fetch_array($result)){
		echo "<option value=\"".$array['id']."\"".((isset($operatore) && $array['id']==$operatore) ? " selected" : "").">".$array['nome']."</option>";
	}
?>
      </select>
<?php } ?>
      <a class="bottone secondario" href="service_pannello.php">Azzera filtri</a>
    </form>
      <p class="legenda"><span class="l-crit">Critica, oltre 15 giorni</span><span class="l-high">Urgente, da 10 giorni</span><span class="l-low">Normale, da 5 giorni</span><span class="l-closed">Documento chiuso</span></p>
      <div class="table">
    <table class="dati" width="100%">
	    <?php 
			if ($objCore->getLoggedOperatoreRole()==$objCore->getRuoloResponsabileId())
				$result=$objCore->getDocumentServiziOperatore();
			else if ($objCore->getLoggedOperatoreRole()==$objCore->getRuoloProtocollatoreId())
				$result=$objCore->getDocuments();
			else $result=$objCore->getDocumentsOperatore();
		?>
        <?php include("../_include/generavista.php");?>
	</table>
</div>
<br>
	<?php
	if(isset($_GET['op']) && $_GET['op']=="modd"){

	echo"<script language=javascript>";
	echo"document.location.href='service_pannello.php'";
	echo"</script>";
	
	}
	?>
</center>
              </p>
    </fieldset>
     </div>
            
    </div>
</div>
<?php include("../_include/bofooter.php"); ?>
</body>
</html>