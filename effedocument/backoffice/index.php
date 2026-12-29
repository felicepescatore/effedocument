<?php ob_start(); // buffer dell'output: header e sessione funzionano anche senza output_buffering nel php.ini ?><!DOCTYPE html>
<!-- Applicazione:eFFe Document-->
<!-- Versione: 1.5.0.0 - Licenza GPL-->
<!-- Data Rilascio: 01 Novembre 2026 (prima versione: 02 Febbraio 2010)-->
<!-- Developer: ing. Felice Pescatore-->
<?php include_once(__DIR__."/../common/core/icone.php"); ?>
<html lang="it">
<head>
<meta charset="ISO-8859-1">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Accesso operatori - eFFe Document</title>
<link href="../common/css/effecss.css?v=1.5.0-8b874b" rel="stylesheet">
</head>
<body>
<main class="accesso">
  <section class="accesso-lato">
    <a class="brand" href="../index.php"><span class="brand-mark" aria-hidden="true"></span>eFFe Document</a>
    <h2>Il registro di protocollo e i documenti del tuo ufficio, in un posto solo.</h2>
    <p>Protocolla, assegna e segui ogni pratica fino alla risposta.</p>
  </section>
  <section class="accesso-modulo">
    <div class="accesso-box">
      <h1>Accedi</h1>
      <p class="sotto-titolo">Area riservata agli operatori.</p>
      <form name="login" action="_security/valida.php" method="post">
        <?php if (isset($_GET['errore'])) { ?>
        <p class="errore" role="alert"><?php echo icona('avviso'); ?>Nome utente o password non corretti.</p>
        <?php } ?>
        <div class="campo">
          <label for="login">Nome utente</label>
          <input name="login" id="login" autocomplete="username" required autofocus>
        </div>
        <div class="campo">
          <label for="password">Password</label>
          <input type="password" name="password" id="password" autocomplete="current-password" required>
        </div>
        <input class="primario" type="submit" value="Accedi" name="Submit">
      </form>
      <div class="accesso-piede">
        <a class="indietro" href="../index.php"><?php echo icona('freccia-sinistra', '', 'ico-sm'); ?>Home page del sito</a>
        <a href="http://www.felicepescatore.it" target="_blank" rel="noopener" title="ing. Felice Pescatore"><img src="../common/images/loghi/logofp.png" width="102" height="58" alt="ing. Felice Pescatore"></a>
      </div>
    </div>
  </section>
</main>
</body>
</html>
