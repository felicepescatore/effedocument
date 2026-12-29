<?php ob_start(); // buffer dell'output: header e sessione funzionano anche senza output_buffering nel php.ini ?><!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Strict//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-strict.dtd">
<html xmlns="http://www.w3.org/1999/xhtml">
<?php
include("../../common/core/core.php");

if (isset($_GET['id_servizio'])) $id_servizio=$_GET['id_servizio'];
else {
	echo"<script language=javascript>";
	echo"document.location.href='docwizard1.php'";
	echo"</script>";	
}

$id_ufficio=$objCore->getUfficioServizio($id_servizio);

?>
<head>
	<meta http-equiv="Content-Type" content="text/html; charset=utf-8" /> 
	<title>EffE Document - DocWizard 2</title>
	<script language="JavaScript" src="../../common/script/ts_picker.js"></script>
	<script src="../../common/script/validation.js" language="JavaScript"></script>
	<script src="../../common/script/effescript.js" language="JavaScript"></script>
	<link rel="stylesheet" type="text/css" media="all" href="../../common/css/effecss.css?v=1.5.0-8b874b" />
<meta name="viewport" content="width=device-width, initial-scale=1">
<script src="../../common/script/effe-ui.js?v=1.5.0-8b874b" defer></script>
 <script language="JavaScript">	
 	function init(){
		define('cognome','string','Nome', null, null);
		define('nome','string','Nome', null, null);
		define('email','email','Email',null,null);	
		define('oggetto','string','Oggetto',10,300);		
	}
  </script>    
</head>
<body onLoad="init();">
<?php $level=2 ?>
<?php include("../include/foheader.php"); ?>
<main id="wrapper" class="fo-main">
  <?php echo passiGuida(2); ?>
  <div class="scheda-guida">
    <h1>Compila la richiesta</h1>
    <dl class="riepilogo">
      <dt>Servizio</dt><dd><?php echo $objCore->getServizioNome($id_servizio); ?></dd>
      <dt>Ufficio</dt><dd><?php echo $objCore->getUfficioNome($objCore->getUfficioServizio($id_servizio)); ?></dd>
    </dl>
    <form action="docwizard3.php" method="post" id="formData" enctype="multipart/form-data" onsubmit="validate();return returnVal;">
      <input type="hidden" value="ins" name="op" />
<?php
	echo "<input type=\"hidden\" name=\"id_servizio\" value=\"".(int)$id_servizio."\">";
	echo "<input type=\"hidden\" name=\"id_ufficio\" value=\"".(int)$id_ufficio."\">";
?>
      <div class="campi-2">
        <div class="campo"><label for="nome">Nome<?php echo obbligatorio(); ?></label><input name="nome" type="text" id="nome" autocomplete="given-name" /></div>
        <div class="campo"><label for="cognome">Cognome<?php echo obbligatorio(); ?></label><input name="cognome" type="text" id="cognome" autocomplete="family-name" /></div>
        <div class="campo"><label for="email">Email<?php echo obbligatorio(); ?></label><input name="email" type="email" id="email" autocomplete="email" /><span class="aiuto">La useremo per inviarti la risposta.</span></div>
        <div class="campo"><label for="telefono">Telefono</label><input name="telefono" type="text" id="telefono" autocomplete="tel" /></div>
      </div>
      <div class="campo"><label for="oggetto">Oggetto della richiesta<?php echo obbligatorio(); ?></label><textarea name="oggetto" id="oggetto" rows="5"></textarea><span class="aiuto">Da 10 a 300 caratteri.</span></div>
      <div class="campo"><label for="file1">Allegato</label><input name="file1" type="file" id="file1" /><span class="aiuto">Facoltativo, fino a 3 MB.</span></div>
      <div class="piede-modulo">
        <a class="bottone secondario" href="docwizard1.php"><?php echo icona('freccia-sinistra'); ?>Cambia servizio</a>
        <button type="submit" name="submit" id="submit" class="primario">Invia la richiesta</button>
      </div>
    </form>
  </div>
</main>
<?php include("../include/folfooter.php"); ?>
</body>
</html>
