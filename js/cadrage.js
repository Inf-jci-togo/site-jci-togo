/* JCI TOGO : cadrage d'une photo dans un cercle (déplacer, agrandir) avant l'envoi */
(function (global) {
  'use strict';
  var SORTIE = 600;
  /* Renvoie une promesse : l'image carrée (JPEG), ou null si la personne annule. */
  function ouvrir(fichier) {
    return new Promise(function (fin, ko) {
      var u = URL.createObjectURL(fichier), im = new Image();
      im.onerror = function () { URL.revokeObjectURL(u); ko(new Error('Image illisible')); };
      im.onload = function () {
        var d = document.createElement('dialog'), res = null; d.className = 'cdr'; d.setAttribute('aria-labelledby', 'cdrTitre');
        d.innerHTML = '<h2 id="cdrTitre">Ajuster la photo</h2><p>Déplacez la photo dans le cercle et réglez sa taille.</p>' +
          '<div class="cdr__zone" tabindex="0" role="application" aria-label="Photo à cadrer : flèches pour déplacer, plus et moins pour la taille"><img alt="" draggable="false"><span class="cdr__cercle" aria-hidden="true"></span></div>' +
          '<label class="cdr__zoom">Taille<input type="range" min="1" max="4" step="0.01" value="1"></label>' +
          '<div class="cdr__bas"><button type="button" class="cdr__non">Annuler</button><button type="button" class="cdr__oui">Enregistrer la photo</button></div>';
        document.body.appendChild(d);
        var zone = d.querySelector('.cdr__zone'), vue = zone.querySelector('img'), curseur = d.querySelector('input');
        vue.src = u; d.showModal();
        var W = im.naturalWidth, H = im.naturalHeight, z = 1, cx = .5, cy = .5; /* centre visé, en part de l'image */
        function cote() { return zone.clientWidth; }
        function ech() { return cote() / Math.min(W, H) * z; }
        function poser() {
          var e = ech(), s = cote(), mx = s / 2 / (W * e), my = s / 2 / (H * e);
          cx = Math.min(1 - mx, Math.max(mx, cx)); cy = Math.min(1 - my, Math.max(my, cy));
          vue.style.width = W * e + 'px'; vue.style.height = H * e + 'px';
          vue.style.transform = 'translate(' + (s / 2 - cx * W * e) + 'px,' + (s / 2 - cy * H * e) + 'px)';
        }
        function zoom(v) { z = Math.min(4, Math.max(1, v)); curseur.value = z; poser(); }
        function bouger(dx, dy) { var e = ech(); cx -= dx / (W * e); cy -= dy / (H * e); poser(); }
        var pts = {}, ecart = 0;
        function dist() { var k = Object.keys(pts); return k.length < 2 ? 0 : Math.hypot(pts[k[0]].x - pts[k[1]].x, pts[k[0]].y - pts[k[1]].y); }
        zone.addEventListener('pointerdown', function (e) { zone.setPointerCapture(e.pointerId); pts[e.pointerId] = { x: e.clientX, y: e.clientY }; ecart = dist(); });
        zone.addEventListener('pointermove', function (e) {
          var p = pts[e.pointerId]; if (!p) return; var n = Object.keys(pts).length, dx = e.clientX - p.x, dy = e.clientY - p.y;
          pts[e.pointerId] = { x: e.clientX, y: e.clientY };
          if (n > 1) { var t = dist(); if (ecart) zoom(z * t / ecart); ecart = t; }
          bouger(dx / n, dy / n);
        });
        ['pointerup', 'pointercancel'].forEach(function (t) { zone.addEventListener(t, function (e) { delete pts[e.pointerId]; ecart = dist(); }); });
        zone.addEventListener('wheel', function (e) { e.preventDefault(); zoom(z * (e.deltaY < 0 ? 1.08 : 1 / 1.08)); }, { passive: false });
        zone.addEventListener('keydown', function (e) {
          var m = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] }[e.key];
          if (m) { e.preventDefault(); bouger(m[0], m[1]); } else if (e.key === '+' || e.key === '=') zoom(z * 1.1); else if (e.key === '-') zoom(z / 1.1);
        });
        curseur.addEventListener('input', function () { zoom(+curseur.value); });
        addEventListener('resize', poser);
        d.querySelector('.cdr__non').addEventListener('click', function () { d.close(); });
        d.querySelector('.cdr__oui').addEventListener('click', function () {
          var part = Math.min(W, H) / z, t = Math.min(SORTIE, Math.max(200, Math.round(part))), cv = document.createElement('canvas'); cv.width = cv.height = t;
          var x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, t, t);
          x.drawImage(im, cx * W - part / 2, cy * H - part / 2, part, part, 0, 0, t, t);
          cv.toBlob(function (b) { res = b; d.close(); }, 'image/jpeg', .88);
        });
        d.addEventListener('close', function () { removeEventListener('resize', poser); URL.revokeObjectURL(u); d.remove(); fin(res); });
        poser(); zone.focus({ preventScroll: true });
      };
      im.src = u;
    });
  }
  global.JCICadrage = { ouvrir: ouvrir };
})(window);
