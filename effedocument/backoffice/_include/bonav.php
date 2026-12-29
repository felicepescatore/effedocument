<?php
// Intestazione del backoffice: barra laterale con marchio, menu e operatore collegato,
// poi il titolo della pagina. Prima di includerla impostare $menuSelezionato con la
// voce di menu attiva ed eventualmente $titoloPagina.
if (!isset($menuSelezionato)) $menuSelezionato = 0;
$ruoloCorrente = $objCore->getLoggedOperatoreRole();
$nomeOperatore = (string)$objCore->getLoggedOperatore();
if (!isset($titoloPagina) || $titoloPagina === '') $titoloPagina = titoloPagina($objCore, $menuSelezionato, $ruoloCorrente);
$e = function ($t) { return htmlspecialchars((string)$t, ENT_QUOTES, 'ISO-8859-1'); };
?>
<aside class="sidebar">
  <div class="sidebar-testa">
    <a class="brand" href="<?php echo paginaIniziale($objCore, $ruoloCorrente); ?>"><span class="brand-mark" aria-hidden="true"></span>eFFe Document</a>
    <a class="home-sito" href="../../index.php" title="Home page del sito" aria-label="Home page del sito"><?php echo icona('casa'); ?></a>
    <button type="button" class="nav-toggle" aria-expanded="false" aria-controls="menu"><?php echo icona('menu'); ?><span class="nascosto">Menu</span></button>
  </div>
  <?php createMenu($objCore, $menuSelezionato, $ruoloCorrente); ?>
  <div class="utente">
    <div class="utente-chi">
      <span class="utente-iniziale" aria-hidden="true"><?php echo $e(strtoupper(substr($nomeOperatore, 0, 1))); ?></span>
      <span><span class="utente-nome"><?php echo $e($nomeOperatore); ?></span><span class="utente-ruolo"><?php echo $e($objCore->getRuoloNome($ruoloCorrente)); ?></span></span>
    </div>
    <div class="utente-azioni">
      <?php if (empty($_SESSION['LDAP'])) { ?><a href="../modifica/modifica_password.php"><?php echo icona('chiave', '', 'ico-sm'); ?>Password</a><?php } ?>
      <a href="javascript:apri('Help','../_help/effedoc.php',900,700);"><?php echo icona('libro', '', 'ico-sm'); ?>Guida</a>
      <a href="../_security/logout.php?private=true"><?php echo icona('esci', '', 'ico-sm'); ?>Esci</a>
    </div>
  </div>
</aside>
<?php if ($titoloPagina !== '') { ?>
<header class="topbar"><h1><?php echo $titoloPagina; ?></h1></header>
<?php } ?>
