<?php ob_start(); // buffer dell'output: header e sessione funzionano anche senza output_buffering nel php.ini ?><!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Strict//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-strict.dtd">
<html xmlns="http://www.w3.org/1999/xhtml">
<?php
include("../../common/core/core.php");
?>
<head>
	<meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
	<title>EffE Document - DocWizard 1</title>
    <link rel="stylesheet" type="text/css" media="all" href="../../common/css/effecss.css?v=1.5.0-8b874b" />
<meta name="viewport" content="width=device-width, initial-scale=1">
<script src="../../common/script/effe-ui.js?v=1.5.0-8b874b" defer></script>    
</head>
<body>
<?php $level=2 ?>
<?php include("../include/foheader.php"); ?>
<main id="wrapper" class="fo-main">
  <?php echo passiGuida(1); ?>
  <h1>A quale servizio &egrave; rivolta la richiesta?</h1>
  <p class="fo-intro">Scegli il servizio: la richiesta arriva direttamente all&rsquo;ufficio che se ne occupa.</p>
<?php
	$result = $objCore->getTipologieAttive();
	while($array=mysql_fetch_array($result)){
		echo "<section class=\"area\"><h2>".icona('cartella').$array['nome']."</h2>";
		$result_sub = $objCore->getServiziAttivi($array['id']);
		$count=0;
		echo "<div class=\"servizi\">";
		while($array_sub = mysql_fetch_array($result_sub)){
			$count++;
			echo "<a class=\"servizio\" href=\"docwizard2.php?id_servizio=".$array_sub['id']."\"><span>".$array_sub['nome']."</span>".icona('freccia-destra')."</a>";
		}
		echo "</div>";
		if ($count==0) echo "<p class=\"vuoto\">Nessun servizio disponibile in quest&rsquo;area.</p>";
		echo "</section>";
	}
?>
</main>
<?php include("../include/folfooter.php"); ?>
</body>
</html>
