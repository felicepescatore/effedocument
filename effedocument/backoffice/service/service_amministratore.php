<?php ob_start(); // buffer dell'output: header e sessione funzionano anche senza output_buffering nel php.ini ?><!DOCTYPE HTML PUBLIC "-//W3C//DTD HTML 4.01 Transitional//EN" "http://www.w3.org/TR/html4/loose.dtd">
<!-- Applicazione:eFFe Document-->
<!-- Versione: 1.5.0.0 - Licenza GPL-->
<!-- Data Rilascio: 01 Novembre 2026 (prima versione: 02 Febbraio 2010)-->
<!-- Developer: ing. Felice Pescatore-->

<?php
include ("../../common/core/core.php");
include("../_include/adminconfig.php");
$arr = array($objCore->getRuoloAmministratoreId());
applySecurity($objCore->getLoggedOperatoreRole(), $arr, $objCore);
?>

<html><head>
<meta http-equiv="content-type" content="text/html;charset=ISO-8859-1">
<script language="JavaScript" src="../../common/script/ts_picker.js"></script>
<script language="JavaScript" src="../../common/script/effescript.js"></script>  
<title>Amministrazione effedocument</title>
<link href="../../common/css/effecss.css?v=1.5.0-8b874b" rel="stylesheet">
<meta name="viewport" content="width=device-width, initial-scale=1">
<script src="../../common/script/effe-ui.js?v=1.5.0-8b874b" defer></script>

</head><body>
<div id="page">
<?php $menuSelezionato=1; include("../_include/bonav.php"); ?>
<div id="spazio" style="padding:7px;font-size:14px;"></div>          
<div align="center">
<?php
	$conta = function ($r) { return $r ? mysql_num_rows($r) : 0; };
	$n_servizi = $conta($objCore->getServiziAttiviTutti());
	$n_uffici = $conta($objCore->getUfficiAttivi());
	$n_operatori = $conta($objCore->getOperatoriAttivi());
	$n_utenti = $conta($objCore->getUtenti());
	$voci_admin = array(
		array('service_servizi.php', 'strati', 'Servizi', 'Tipologie di richiesta e servizi, con il workflow che seguono.', $n_servizi.($n_servizi==1 ? ' attivo' : ' attivi')),
		array('service_uffici.php', 'edificio', 'Uffici', 'Gli uffici che ricevono e lavorano i documenti.', $n_uffici.($n_uffici==1 ? ' attivo' : ' attivi')),
		array('service_operatori.php', 'persone', 'Operatori', 'Account, ruoli e servizi assegnati a ciascuno.', $n_operatori.($n_operatori==1 ? ' attivo' : ' attivi')),
		array('service_utenti.php', 'persona', 'Utenti', 'Chi ha inviato almeno un documento.', $n_utenti.($n_utenti==1 ? ' utente' : ' utenti')),
		array('service_extra.php?tipo='.$objCore->getExtraAvvisiId(), 'megafono', 'Avvisi', 'Comunicazioni pubblicate nel front office.', ''),
		array('service_extra.php?tipo='.$objCore->getExtraKnowledgebaseId(), 'domanda', 'Domande frequenti', 'Le risposte che i cittadini trovano prima di scrivere.', ''),
		array('service_configurazioni.php', 'ingranaggio', 'Configurazione', 'Dati dell&rsquo;ente e accesso con LDAP.', ''),
	);
?>
  <p class="fo-intro" style="margin-bottom:22px">Da qui configuri l&rsquo;ente e decidi chi pu&ograve; lavorare sui documenti. Gli amministratori non vedono i documenti protocollati.</p>
  <div class="azioni azioni-admin">
<?php foreach ($voci_admin as $v) { ?>
    <a class="azione" href="<?php echo $v[0]; ?>"><?php echo icona($v[1]); ?><h2><?php echo $v[2]; ?></h2><p><?php echo $v[3]; ?></p><?php if ($v[4] !== '') { ?><span class="conteggio"><?php echo $v[4]; ?></span><?php } ?></a>
<?php } ?>
  </div>
</div>
<?php include("../_include/bofooter.php"); ?>
</div>
</body>
</html>