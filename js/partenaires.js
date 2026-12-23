/* JCI TOGO : logos des partenaires (accueil, page Partenaires, page de chaque OL).
   Un bloc reste caché tant qu'aucun partenaire n'est enregistré. */
(function (global) {
  'use strict';
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function carte(p) {
    var logo = /^https:\/\//.test(p.logo_url || ''), site = /^https?:\/\//.test(p.site_url || '');
    var h = (logo ? '<span class="pa-logo"><img src="' + esc(p.logo_url) + '" alt="" loading="lazy"></span>' : '<span class="pa-logo pa-logo--nom" aria-hidden="true">' + esc(p.nom.trim().charAt(0).toUpperCase()) + '</span>') +
      '<strong>' + esc(p.nom) + '</strong>' + (p.secteur ? '<span class="pa-sect">' + esc(p.secteur) + '</span>' : '') + (p.depuis ? '<span class="pa-sect">Partenaire depuis ' + (+p.depuis) + '</span>' : '');
    return '<li>' + (site ? '<a class="pa-carte" href="' + esc(p.site_url) + '" target="_blank" rel="noopener noreferrer">' + h + '</a>' : '<div class="pa-carte">' + h + '</div>') + '</li>';
  }
  function grille(L) { return '<ul class="pa-grille" role="list">' + L.map(carte).join('') + '</ul>'; }
  var COLS = 'id, nom, secteur, logo_url, site_url, depuis, ordre, ol_id';
  function lire(c) { return c.from('partenaires').select(COLS + ', organisations_locales(nom, slug)').eq('publie', true).order('ordre').order('id').then(function (r) { return r.data || []; }); }
  function pourOl(c, ol, bloc, zone) {
    return c.from('partenaires').select(COLS).eq('publie', true).eq('ol_id', ol).order('ordre').order('id').then(function (r) { var L = r.data || []; if (L.length) { zone.innerHTML = grille(L); bloc.hidden = false; } return L.length; });
  }
  function demarrer() {
    var nat = document.getElementById('partNat'), ols = document.getElementById('partOl'), c = global.JCIAuth && JCIAuth.client();
    if (!c || (!nat && !ols)) return;
    lire(c).then(function (T) {
      var N = T.filter(function (p) { return p.ol_id == null; });
      if (nat && N.length) {
        nat.querySelector('[data-grille]').innerHTML = grille(N); nat.hidden = false;
        var v = document.getElementById('partVide'); if (v) v.hidden = true; var k = document.querySelector('.part-kpis'); if (k) k.hidden = true;
      }
      if (!ols) return;
      var G = {}, O = [];
      T.forEach(function (p) { if (p.ol_id == null || !p.organisations_locales) return; if (!G[p.ol_id]) { G[p.ol_id] = []; O.push(p.ol_id); } G[p.ol_id].push(p); });
      O.sort(function (a, b) { return a - b; });
      if (O.length) { ols.querySelector('[data-grille]').innerHTML = O.map(function (k) { var o = G[k][0].organisations_locales; return '<h3><a href="organisation.html?ol=' + esc(o.slug) + '#partenaires">JCI ' + esc(o.nom) + '</a></h3>' + grille(G[k]); }).join(''); ols.hidden = false; }
    });
  }
  global.JCIPartenaires = { pourOl: pourOl };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarrer); else demarrer();
})(window);
