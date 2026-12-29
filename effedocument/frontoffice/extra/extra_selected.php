<?php ob_start(); // buffer dell'output: header e sessione funzionano anche senza output_buffering nel php.ini ?><!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Strict//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-strict.dtd">
<html xmlns="http://www.w3.org/1999/xhtml">
<?php
include("../../common/core/core.php");

$tipo=$_GET['tipo'];
$servizio=$_GET['servizio'];



if($tipo==$objCore->getExtraAvvisiId()){ 
	$result = $objCore->getExtraServizio($servizio,$objCore->getExtraAvvisiId());
}
else if($tipo==$objCore->getExtraKnowledgebaseId()){ 
	$result = $objCore->getExtraServizio($servizio,$objCore->getExtraKnowledgebaseId());
}
?>
<head>
	<meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
	<title>EffE Document - Info</title>
	<link rel="stylesheet" type="text/css" media="all" href="../../common/css/effecss.css?v=1.5.0-8b874b" />
<meta name="viewport" content="width=device-width, initial-scale=1">
<script src="../../common/script/effe-ui.js?v=1.5.0-8b874b" defer></script>      
<style type="text/css">
<!--
.Stile1 {font-size: 12px}
-->
</style>
</head>
<body>
<?php $level=2 ?>
<?php include("../include/foheader.php"); ?>
<main id="wrapper" class="fo-main">
<?php $e_avvisi = ($tipo==$objCore->getExtraAvvisiId()); ?>
  <p><a class="indietro" href="extra.php?tipo=<?php echo $tipo ?>"><?php echo icona('freccia-sinistra','','ico-sm'); ?> <?php echo $e_avvisi ? "Tutti gli avvisi" : "Tutte le domande frequenti"; ?></a></p>
  <div class="fo-intro"><h1><?php echo ($e_avvisi ? "Avvisi" : "Domande frequenti")." su ".$objCore->getServizioNome($servizio); ?></h1></div>
  <section class="elenco">
<?php
	$trovati=0;
	while($array=mysql_fetch_array($result)){
		$trovati++;
		echo "<div class=\"navitem\"><a href=\"extra_leggi.php?tipo=".$tipo."&id=".$array['id']."\">".($array['titolo_domanda']!="" ? $array['titolo_domanda'] : $array['breve'])."</a> <small>".visualizzaDataEuro($array['data'])."</small></div>";
	}
	if ($trovati==0) echo "<p class=\"vuoto\">Per questo servizio non c&rsquo;&egrave; ancora nulla di pubblicato.</p>";
?>
  </section>
</main>
<?php include("../include/folfooter.php"); ?>
</body>
</html>
