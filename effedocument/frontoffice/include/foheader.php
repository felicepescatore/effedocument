<?php
	if (isset($level) && $level==2) $prefix = "../";
	else $prefix = "";
	// voce attiva del menu, ricavata dalla pagina
	$pagina_fo = basename($_SERVER['PHP_SELF']);
	$tipo_fo = isset($_GET['tipo']) ? $_GET['tipo'] : '';
	$attiva_fo = 'sportello';
	if (strpos($pagina_fo, 'docwizard') === 0) $attiva_fo = 'invia';
	elseif (strpos($pagina_fo, 'extra') === 0) $attiva_fo = ($tipo_fo == $objCore->getExtraAvvisiId()) ? 'avvisi' : 'faq';
	$cur = function ($v) use ($attiva_fo) { return $v === $attiva_fo ? ' aria-current="page"' : ''; };
?>
<header class="sitebar">
  <div class="sitebar-in">
    <a class="home-sito" href="<?php echo $prefix ?>../index.php" title="Home page del sito" aria-label="Home page del sito"><?php echo icona('casa'); ?></a>
    <a class="brand" href="<?php echo $prefix ?>index.php"><span class="brand-mark" aria-hidden="true"></span>eFFe Document</a>
    <nav aria-label="Sezioni">
      <a href="<?php echo $prefix ?>index.php"<?php echo $cur('sportello'); ?>>Sportello</a>
      <a href="<?php echo $prefix ?>wizard/docwizard1.php"<?php echo $cur('invia'); ?>>Invia un documento</a>
      <a href="<?php echo $prefix ?>extra/extra.php?tipo=<?php echo $objCore->getExtraKnowledgebaseId(); ?>"<?php echo $cur('faq'); ?>>Domande frequenti</a>
      <a href="<?php echo $prefix ?>extra/extra.php?tipo=<?php echo $objCore->getExtraAvvisiId(); ?>"<?php echo $cur('avvisi'); ?>>Avvisi</a>
    </nav>
    <form class="cerca" action="<?php echo $prefix ?>extra/extra_cerca.php" method="post" role="search">
      <label for="keyword" class="nascosto">Cerca nelle domande frequenti</label>
      <input type="text" name="keyword" id="keyword" placeholder="Cerca nelle domande frequenti">
      <button type="submit" name="button" id="button" aria-label="Cerca"><?php echo icona('cerca'); ?></button>
    </form>
  </div>
</header>
