<?php ob_start(); // buffer dell'output: header e sessione funzionano anche senza output_buffering nel php.ini ?><!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Strict//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-strict.dtd">
<html xmlns="http://www.w3.org/1999/xhtml">
<?php
include("../../common/core/core.php");

$keyword= $_POST['keyword'];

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
  <div class="fo-intro"><h1>Risultati della ricerca</h1><p>Hai cercato &laquo;<?php echo htmlspecialchars((string)$keyword, ENT_QUOTES, 'ISO-8859-1'); ?>&raquo; tra avvisi e domande frequenti.</p></div>
  <section class="elenco">
<?php
	$result = $objCore->cercaExtra($keyword);
	$find=false;
	while($array=mysql_fetch_array($result)){
		$find=true;
		$tipo_r = ($array['id_tipo']==$objCore->getExtraAvvisiId()) ? "Avviso" : "Domanda frequente";
		echo "<div class=\"navitem\"><a href=\"extra_leggi.php?tipo=".$array['id_tipo']."&id=".$array['id']."\">".($array['titolo_domanda']!="" ? $array['titolo_domanda'] : $array['breve'])."</a> <small>".$tipo_r.", ".visualizzaDataEuro($array['data'])."</small></div>";
	}
	if (!$find) echo "<p class=\"vuoto\">Nessun risultato. Prova con un&rsquo;altra parola oppure <a href=\"../wizard/docwizard1.php\">invia una richiesta</a>.</p>";
?>
  </section>
</main>
<?php include("../include/folfooter.php"); ?>
</body>
</html>
