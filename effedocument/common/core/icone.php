<?php
/**
 * eFFe Document - icone vettoriali
 *
 * Un unico set disegnato su griglia 24x24, tratto 1.75, estremi arrotondati.
 * Le icone sono inserite direttamente nella pagina (niente file da scaricare)
 * e prendono il colore del testo che le circonda.
 *
 * Uso: echo icona('occhio');            decorativa (nascosta agli screen reader)
 *      echo icona('occhio', 'Dettagli'); con testo alternativo
 */

function icone_disegni()
{
    static $d = null;
    if ($d !== null) return $d;
    $d = array(
        // navigazione
        'casa'         => '<path d="M3.5 11 12 4l8.5 7"/><path d="M5.5 9.5V20h4.75v-5.5h3.5V20h4.75V9.5"/>',
        'vassoio'      => '<path d="M3.5 13.5 6 5h12l2.5 8.5V19a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1z"/><path d="M3.5 13.5h4.75l1.25 2.5h5l1.25-2.5h4.75"/>',
        'cerca'        => '<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/>',
        'entrata'      => '<path d="M14 4h4.5a1.5 1.5 0 0 1 1.5 1.5v13a1.5 1.5 0 0 1-1.5 1.5H14"/><path d="M4 12h10.5"/><path d="m10.5 8 4 4-4 4"/>',
        'uscita'       => '<path d="M10 4H5.5A1.5 1.5 0 0 0 4 5.5v13A1.5 1.5 0 0 0 5.5 20H10"/><path d="M9.5 12H20"/><path d="m16 8 4 4-4 4"/>',
        'grafico'      => '<path d="M4 20V4"/><path d="M4 20h16"/><rect x="7.5" y="11" width="3" height="6" rx=".5"/><rect x="12.5" y="7" width="3" height="10" rx=".5"/><rect x="17.5" y="13" width="2.5" height="4" rx=".5"/>',
        'strati'       => '<path d="m12 4 8.5 4.5L12 13 3.5 8.5z"/><path d="m3.5 12.5 8.5 4.5 8.5-4.5"/><path d="m3.5 16.5 8.5 4.5 8.5-4.5"/>',
        'edificio'     => '<path d="M5 20V5.5A1.5 1.5 0 0 1 6.5 4h7A1.5 1.5 0 0 1 15 5.5V20"/><path d="M15 10h3.5a1.5 1.5 0 0 1 1.5 1.5V20"/><path d="M3 20h18"/><path d="M8.5 8h3M8.5 11.5h3M8.5 15h3"/>',
        'ingranaggio'  => '<circle cx="12" cy="12" r="3"/><path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M5.6 18.4l1.6-1.6M16.8 7.2l1.6-1.6"/>',
        'persone'      => '<circle cx="9" cy="8.5" r="3.25"/><path d="M3.5 19.5a5.5 5.5 0 0 1 11 0"/><path d="M15.5 5.5a3.25 3.25 0 0 1 0 6"/><path d="M17.5 14.5a5.5 5.5 0 0 1 3 5"/>',
        'persona'      => '<circle cx="12" cy="8.5" r="3.75"/><path d="M5 20a7 7 0 0 1 14 0"/>',
        'tesserino'    => '<rect x="3.5" y="5" width="17" height="14" rx="1.5"/><circle cx="9" cy="11" r="2"/><path d="M5.75 16a3.25 3.25 0 0 1 6.5 0"/><path d="M14.5 10h3.5M14.5 13.5h3.5"/>',
        'megafono'     => '<path d="M4 10v4h3l7 4.5V5.5L7 10z"/><path d="M17.5 9a4 4 0 0 1 0 6"/>',
        'domanda'      => '<circle cx="12" cy="12" r="8.5"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5v.4"/><path d="M12 16.75h.01"/>',
        'libro'        => '<path d="M4 5.5h5.5A2.5 2.5 0 0 1 12 8v11.5a2 2 0 0 0-2-2H4z"/><path d="M20 5.5h-5.5A2.5 2.5 0 0 0 12 8v11.5a2 2 0 0 1 2-2h6z"/>',
        'chiave'       => '<circle cx="8" cy="15.5" r="3.75"/><path d="m10.75 12.75 8.25-8.25"/><path d="m16 7.5 2.5 2.5"/><path d="m13.5 10 2 2"/>',
        'esci'         => '<path d="M10 4H5.5A1.5 1.5 0 0 0 4 5.5v13A1.5 1.5 0 0 0 5.5 20H10"/><path d="M9.5 12H20"/><path d="m16 8 4 4-4 4"/>',
        'menu'         => '<path d="M4 7h16M4 12h16M4 17h16"/>',
        'chiudi'       => '<path d="m6 6 12 12M18 6 6 18"/>',
        // documenti e azioni
        'occhio'       => '<path d="M2.75 12S6 5.75 12 5.75 21.25 12 21.25 12 18 18.25 12 18.25 2.75 12 2.75 12z"/><circle cx="12" cy="12" r="2.75"/>',
        'codice-barre' => '<path d="M4 6v12M7 6v12M9.5 6v12M13 6v12M15.5 6v12M17.5 6v12M20 6v12"/>',
        'busta'        => '<rect x="3.5" y="5.5" width="17" height="13" rx="1.5"/><path d="m4 7 8 6 8-6"/>',
        'graffetta'    => '<path d="m18.5 11.5-6.8 6.8a4.25 4.25 0 0 1-6-6l7.5-7.5a2.85 2.85 0 0 1 4 4l-7.4 7.4a1.4 1.4 0 0 1-2-2l6.7-6.7"/>',
        'matita'       => '<path d="M15.5 4.5 19.5 8.5 8.5 19.5H4.5v-4z"/><path d="m13 7 4 4"/>',
        'interruttore' => '<rect x="3" y="7" width="18" height="10" rx="5"/><circle cx="16" cy="12" r="2.75"/>',
        'cestino'      => '<path d="M4.5 7h15"/><path d="M9.5 7V4.75h5V7"/><path d="M6.5 7l.9 12.1A1 1 0 0 0 8.4 20h7.2a1 1 0 0 0 1-.9L17.5 7"/><path d="M10.25 11v5M13.75 11v5"/>',
        'cartella'     => '<path d="M3.5 7A1.5 1.5 0 0 1 5 5.5h4.5l2 2.5H19A1.5 1.5 0 0 1 20.5 9.5v8A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5z"/>',
        'calendario'   => '<rect x="4" y="5.5" width="16" height="14.5" rx="1.5"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
        'documento'    => '<path d="M6 3.5h8l4 4V20a.5.5 0 0 1-.5.5h-11A.5.5 0 0 1 6 20z"/><path d="M14 3.5V8h4"/><path d="M9 12.5h6M9 16h4"/>',
        'documento-piu'=> '<path d="M6 3.5h8l4 4V20a.5.5 0 0 1-.5.5h-11A.5.5 0 0 1 6 20z"/><path d="M14 3.5V8h4"/><path d="M12 11v6M9 14h6"/>',
        'timbro'       => '<path d="M9.5 4.5h5l-.75 6h-3.5z"/><path d="M5 14.5a1.5 1.5 0 0 1 1.5-1.5h11a1.5 1.5 0 0 1 1.5 1.5v2H5z"/><path d="M5 20h14"/>',
        'scarica'      => '<path d="M12 4v11"/><path d="m7.5 10.5 4.5 4.5 4.5-4.5"/><path d="M4.5 19.5h15"/>',
        'piu'          => '<path d="M12 5v14M5 12h14"/>',
        'filtro'       => '<path d="M4 5.5h16l-6 7.25V19l-4-2v-4.25z"/>',
        'freccia-destra'  => '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
        'freccia-sinistra'=> '<path d="M19 12H5"/><path d="m11 6-6 6 6 6"/>',
        'scambia'      => '<path d="M5 8h13"/><path d="m14.5 4.5 3.5 3.5-3.5 3.5"/><path d="M19 16H6"/><path d="m9.5 12.5-3.5 3.5 3.5 3.5"/>',
        'ingresso'     => '<path d="M18 6 7 17"/><path d="M7 9v8h8"/>',
        'uscita-doc'   => '<path d="M6 18 17 7"/><path d="M9 7h8v8"/>',
        // stati
        'ok'           => '<circle cx="12" cy="12" r="8.5"/><path d="m8.5 12.25 2.5 2.5 4.75-5"/>',
        'avviso'       => '<path d="M12 4 21 19.5H3z"/><path d="M12 10v4.5M12 17h.01"/>',
        'info'         => '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.75h.01"/>',
        'lucchetto'    => '<rect x="5" y="10.5" width="14" height="9.5" rx="1.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
    );
    return $d;
}

function icona($nome, $titolo = '', $classe = '')
{
    $disegni = icone_disegni();
    if (!isset($disegni[$nome])) return '';
    $classi = 'ico ico-' . $nome . ($classe !== '' ? ' ' . $classe : '');
    if ($titolo !== '') {
        $t = htmlspecialchars($titolo, ENT_QUOTES, 'ISO-8859-1');
        $a11y = ' role="img" aria-label="' . $t . '"><title>' . $t . '</title';
    } else {
        $a11y = ' aria-hidden="true" focusable="false"';
    }
    return '<svg class="' . $classi . '" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"' . $a11y . '>' . $disegni[$nome] . '</svg>';
}

/** Etichetta del numero di protocollo: l'elemento distintivo dell'interfaccia. */
function etichettaProtocollo($protocollo, $tipo = null, $classe = '')
{
    $icona = '';
    if ($tipo !== null && $tipo !== '') {
        $uscita = (stripos((string)$tipo, 'usc') !== false);
        $icona = icona($uscita ? 'uscita-doc' : 'ingresso', $uscita ? 'in uscita' : 'in ingresso');
    }
    return '<span class="prot' . ($classe !== '' ? ' ' . $classe : '') . '">' . $icona . '<span class="prot-num">' . $protocollo . '</span></span>';
}

/** Segno dei campi obbligatori. */
function obbligatorio()
{
    return '<span class="obbligatorio" title="Campo obbligatorio">*</span>';
}

/** Passi della procedura guidata di invio (front office). */
function passiGuida($attivo)
{
    $passi = array(1 => 'Scegli il servizio', 2 => 'Compila la richiesta', 3 => 'Ricevi il protocollo');
    $h = '<ol class="passi-guida" aria-label="Passi della richiesta">';
    foreach ($passi as $n => $t) {
        $c = $n < $attivo ? 'fatto' : ($n == $attivo ? 'attivo' : '');
        $h .= '<li class="' . $c . '"' . ($n == $attivo ? ' aria-current="step"' : '') . '><span class="n">' . $n . '</span><span class="t">' . $t . '</span></li>';
    }
    return $h . '</ol>';
}
