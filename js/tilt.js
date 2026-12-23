/* Carte inclinable (tilt card) des Organisations Locales.
   La carte penche vers la souris ; au doigt, elle penche le temps de l'appui. */
(function () {
  'use strict';
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var MAX = 9; // inclinaison maximale en degrés
  document.querySelectorAll('.olcard').forEach(function (c) {
    var r = null, x = 0, y = 0, attente = false;
    function poser() {
      attente = false;
      if (!r) return;
      var px = Math.min(1, Math.max(0, (x - r.left) / r.width)), py = Math.min(1, Math.max(0, (y - r.top) / r.height)), s = c.style;
      s.setProperty('--ry', ((px - .5) * 2 * MAX).toFixed(2) + 'deg');
      s.setProperty('--rx', ((.5 - py) * 2 * MAX).toFixed(2) + 'deg');
      s.setProperty('--gx', (px * 100).toFixed(1) + '%');
      s.setProperty('--gy', (py * 100).toFixed(1) + '%');
      s.setProperty('--ox', ((.5 - px) * 30).toFixed(1) + 'px');
      s.setProperty('--oy', (18 + (.5 - py) * 20).toFixed(1) + 'px');
    }
    function suivre(e) { x = e.pageX; y = e.pageY; if (!attente) { attente = true; requestAnimationFrame(poser); } }
    function entrer(e) {
      if (!r) { // mesure prise carte à plat, en coordonnées de page (le défilement ne fausse rien)
        var b = c.getBoundingClientRect(); r = { left: b.left + scrollX, top: b.top + scrollY, width: b.width, height: b.height };
      }
      c.classList.remove('tilt-retour'); c.classList.add('is-tilt'); suivre(e);
    }
    function sortir() {
      if (!r) return;
      r = null; c.classList.remove('is-tilt'); c.classList.add('tilt-retour');
    }
    c.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch') entrer(e); });
    c.addEventListener('pointerdown', function (e) { if (e.pointerType === 'touch') entrer(e); });
    c.addEventListener('pointermove', function (e) { if (r) suivre(e); });
    ['pointerleave', 'pointerup', 'pointercancel'].forEach(function (n) {
      c.addEventListener(n, function (e) { if (n !== 'pointerup' || e.pointerType === 'touch') sortir(); });
    });
  });
})();
