/**
 * ════════════════════════════════════════════════════════════════════
 *  JCI TOGO — Institut National de Formation (INF)
 *  FICHIER : js/ui.js — Composants UI transversaux
 *  Dépendances : css/pages.css (classes .skip-link, .back-to-top)
 * ════════════════════════════════════════════════════════════════════
 *
 *  Injecte automatiquement sur toutes les pages :
 *    · Lien "Aller au contenu principal" (accessibilité clavier)
 *    · Bouton "Retour en haut" (visible après 400 px de scroll)
 *
 * ════════════════════════════════════════════════════════════════════
 */

(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {

    /* ── 1. SKIP LINK ──────────────────────────────────────── */
    var main = document.querySelector('main') || document.querySelector('[role="main"]');
    if (main) {
      if (!main.id) main.id = 'main-content';

      var skip = document.createElement('a');
      skip.href      = '#' + main.id;
      skip.className = 'skip-link';
      skip.textContent = 'Aller au contenu principal';
      document.body.insertBefore(skip, document.body.firstChild);
    }

    /* ── 2. BOUTON RETOUR EN HAUT ──────────────────────────── */
    var btn = document.createElement('button');
    btn.className  = 'back-to-top';
    btn.type       = 'button';
    btn.setAttribute('aria-label', 'Retour en haut de la page');
    btn.setAttribute('title', 'Retour en haut');
    btn.innerHTML  =
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" ' +
      'stroke="currentColor" stroke-width="2.5" stroke-linecap="round" ' +
      'stroke-linejoin="round" aria-hidden="true">' +
      '<polyline points="18 15 12 9 6 15"/></svg>';
    document.body.appendChild(btn);

    /* Afficher / masquer selon la position de scroll */
    var THRESHOLD = 400;
    function onScroll() {
      btn.classList.toggle('is-visible', window.scrollY > THRESHOLD);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    /* Scroll vers le haut au clic */
    btn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

  });

}());

(function () {
  'use strict';
  /* Le menu ne doit jamais être coupé, quels que soient les liens affichés et la longueur du prénom */
  var navbar = document.getElementById('navbar'); if (!navbar) return;
  var nav = navbar.querySelector('.navbar__nav'), attente = 0;
  function deborde() { return nav && nav.offsetParent && nav.scrollWidth > nav.clientWidth + 1; }
  function ajuster() {
    navbar.classList.add('navbar--mesure'); /* sans transition, sinon la mesure se fait avant le resserrement */
    navbar.classList.remove('navbar--serre', 'navbar--tiroir');
    if (deborde()) navbar.classList.add('navbar--serre');
    if (deborde()) navbar.classList.add('navbar--tiroir');
    void navbar.offsetWidth; navbar.classList.remove('navbar--mesure');
  }
  function bientot() { cancelAnimationFrame(attente); attente = requestAnimationFrame(ajuster); }
  window.addEventListener('resize', bientot);
  window.addEventListener('load', bientot);
  document.addEventListener('jci:auth', bientot);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(bientot);
  ajuster();
})();
