<?php ob_start(); // buffer dell'output: header e sessione funzionano anche senza output_buffering nel php.ini ?><!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Strict//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-strict.dtd">
<html xmlns="http://www.w3.org/1999/xhtml">
<?php
include("../common/core/core.php");

?>
<head>
	<meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
	<title>Effe Document</title>
	<link rel="stylesheet" type="text/css" media="all" href="../common/css/effecss.css?v=1.5.0-8b874b" />
<meta name="viewport" content="width=device-width, initial-scale=1">
<script src="../common/script/effe-ui.js?v=1.5.0-8b874b" defer></script>        
</head>
<body>
<?php include("include/foheader.php"); ?>
<div id="wrapper" class="fo-main">
    	<div id="secWrapper">
       	  <div id="container" class="clearfix">
       	    <div class="fo-intro">
  <h1>Sportello documenti</h1>
  <p>Invia una richiesta o un documento agli uffici: ricevi subito un numero di protocollo. Prima di scrivere, controlla se la tua domanda ha gi&agrave; una risposta tra le domande frequenti.</p>
</div>
<div class="azioni">
  <a class="azione principale" href="wizard/docwizard1.php">
    <?php echo icona('documento-piu'); ?>
    <h2>Invia un documento</h2>
    <p>Compila il modulo, allega un file e ricevi il numero di protocollo.</p>
  </a>
  <a class="azione" href="extra/extra.php?tipo=<?php echo $objCore->getExtraKnowledgebaseId() ?>">
    <?php echo icona('domanda'); ?>
    <h2>Domande frequenti</h2>
    <p>Le risposte alle domande pi&ugrave; comuni, divise per argomento.</p>
  </a>
  <a class="azione" href="extra/extra.php?tipo=<?php echo $objCore->getExtraAvvisiId() ?>">
    <?php echo icona('megafono'); ?>
    <h2>Avvisi</h2>
    <p>Comunicazioni e annunci pubblicati dagli uffici.</p>
  </a>
</div>
<div class="elenchi">
  <section class="elenco">
    <h2>Ultimi avvisi</h2>
    <?php
	$trovati=0;
	$result = $objCore->getAvvisiHomePage();
	while($array=mysql_fetch_array($result)){
		$trovati++;
		echo "<div class=\"navitem\"><a href=\"extra/extra_leggi.php?tipo=".$objCore->getExtraAvvisiId()."&id=".$array['id']."\">".$array['titolo_domanda']."</a> <small>".visualizzaDataEuro($array['data'])."</small></div>";
	}
	if ($trovati==0) echo "<p class=\"vuoto\">Per ora non ci sono avvisi.</p>";
    ?>
  </section>
  <section class="elenco">
    <h2>Ultime domande frequenti</h2>
    <?php
	$trovati=0;
	$result = $objCore->getKnowledgebaseHomePage();
	while($array=mysql_fetch_array($result)){
		$trovati++;
		echo "<div class=\"navitem\"><a href=\"extra/extra_leggi.php?tipo=".$objCore->getExtraKnowledgebaseId()."&id=".$array['id']."\">".$array['titolo_domanda']."</a> <small>".visualizzaDataEuro($array['data'])."</small></div>";
	}
	if ($trovati==0) echo "<p class=\"vuoto\">Per ora non ci sono domande frequenti.</p>";
    ?>
  </section>
</div>
       	  </div>
  </div>
</div>
<?php include("include/folfooter.php"); ?>
</body>
</html>
