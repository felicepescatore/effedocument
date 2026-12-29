<?php ob_start(); // buffer dell'output: header e sessione funzionano anche senza output_buffering nel php.ini ?><!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Strict//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-strict.dtd">
<html xmlns="http://www.w3.org/1999/xhtml">

<?php
include("../../common/core/core.php");


$id=$_GET['id'];
$tipo=$_GET['tipo'];

$array = $objCore->getExtra($id);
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
.Stile2 {font-size: 16px}
-->
</style>
</head>
<body>
<?php $level=2 ?>
<?php include("../include/foheader.php"); ?>
<main id="wrapper" class="fo-main">
<?php $e_avvisi = ($tipo==$objCore->getExtraAvvisiId()); ?>
  <p><a class="indietro" href="extra.php?tipo=<?php echo $tipo ?>"><?php echo icona('freccia-sinistra','','ico-sm'); ?> <?php echo $e_avvisi ? "Tutti gli avvisi" : "Tutte le domande frequenti"; ?></a></p>
  <article class="scheda-guida lettura">
    <p class="sotto">Pubblicato il <?php echo visualizzaDataEuro($array['data']); ?></p>
    <h1><?php echo $array['titolo_domanda']; ?></h1>
    <?php if (trim($array['breve']) != "") { ?><p class="sommario-lettura"><?php echo $array['breve']; ?></p><?php } ?>
    <div class="testo-lettura"><?php echo $array['descrizione_risposta']; ?></div>
  </article>
</main>
<?php include("../include/folfooter.php"); ?>
</body>
</html>
