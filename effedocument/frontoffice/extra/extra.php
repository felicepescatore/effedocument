<?php ob_start(); // buffer dell'output: header e sessione funzionano anche senza output_buffering nel php.ini ?><!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Strict//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-strict.dtd">
<html xmlns="http://www.w3.org/1999/xhtml">
<?php
include("../../common/core/core.php");

if (isset($_get['id'])) $id=$_GET['id'];
$tipo=$_GET['tipo'];


if($tipo==$objCore->getExtraAvvisiId()){ 
	$result = $objCore->getExtraVisibili($objCore->getExtraAvvisiId());
}
else if($tipo==$objCore->getExtraKnowledgebaseId()){ 
	$result = $objCore->getExtraVisibili($objCore->getExtraKnowledgebaseId());
}
?>
<head>
	<meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
	<title>EffE Document - Info</title>
	<link rel="stylesheet" type="text/css" media="all" href="../../common/css/effecss.css?v=1.5.0-8b874b" />
<meta name="viewport" content="width=device-width, initial-scale=1">
<script src="../../common/script/effe-ui.js?v=1.5.0-8b874b" defer></script>      
</head>
<body>
<?php $level=2 ?>
<?php include("../include/foheader.php"); ?>
<main id="wrapper" class="fo-main">
<?php
	$e_avvisi = ($tipo==$objCore->getExtraAvvisiId());
	$titolo_extra = $e_avvisi ? "Avvisi" : "Domande frequenti";
?>
  <div class="fo-intro">
    <h1><?php echo $titolo_extra; ?></h1>
    <p><?php echo $e_avvisi ? "Le comunicazioni pubblicate dagli uffici, divise per servizio." : "Le risposte alle domande pi&ugrave; comuni, divise per servizio. Se non trovi la tua, invia una richiesta."; ?></p>
  </div>
  <div class="elenchi">
    <section class="elenco">
      <h2><?php echo $e_avvisi ? "Gli ultimi pubblicati" : "Le ultime aggiunte"; ?></h2>
<?php
	$trovati=0;
	$result = $e_avvisi ? $objCore->getAvvisiHomePage() : $objCore->getKnowledgebaseHomePage();
	while($array=mysql_fetch_array($result)){
		$trovati++;
		echo "<div class=\"navitem\"><a href=\"extra_leggi.php?tipo=".$tipo."&id=".$array['id']."\">".$array['titolo_domanda']."</a> <small>".visualizzaDataEuro($array['data'])."</small></div>";
	}
	if ($trovati==0) echo "<p class=\"vuoto\">Per ora non c&rsquo;&egrave; nulla di pubblicato.</p>";
?>
    </section>
    <section class="elenco">
      <h2>Per servizio</h2>
<?php
	$result = $objCore->getTipologieAttive();
	while($array=mysql_fetch_array($result)){
		echo "<div class=\"area-extra\"><strong>".$array['nome']."</strong>";
		$result_sub = $objCore->getServiziAttivi($array['id']);
		$n_sub=0;
		while($array_sub=mysql_fetch_array($result_sub)){
			$n_sub++;
			echo "<div class=\"navitem\"><a href=\"extra_selected.php?tipo=".$tipo."&servizio=".$array_sub['id']."\">".$array_sub['nome']."</a> <small>".$objCore->getExtraServizioTotale($array_sub['id'], $tipo)."</small></div>";
		}
		if ($n_sub==0) echo "<p class=\"vuoto\">Nessun servizio attivo.</p>";
		echo "</div>";
	}
?>
    </section>
  </div>
</main>
<?php include("../include/folfooter.php"); ?>
</body>
</html>
