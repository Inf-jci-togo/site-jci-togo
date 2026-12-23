/* JCI TOGO : aides communes aux pages des OL et des événements (dates, sigles, lignes d'événement) */
(function (global) {
  'use strict';
  var MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  var COURT = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  var JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  var REGIONS = {
    lome: { nom: 'Grand Lomé', c: '#0097D7', sur: '#130F2D' }, maritime: { nom: 'Maritime', c: '#57BCBC', sur: '#130F2D' },
    plateaux: { nom: 'Plateaux', c: '#1F4789', sur: '#FFFFFF' }, kara: { nom: 'Kara', c: '#EFC40F', sur: '#130F2D' }, national: { nom: 'National', c: '#130F2D', sur: '#FFFFFF' }
  };
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function part(d) { return String(d || '').slice(0, 10).split('-').map(Number); }
  function jour(n) { return n === 1 ? '1er' : String(n); }
  function dfr(d) { if (!d) return ''; var p = part(d); return jour(p[2]) + ' ' + MOIS[p[1] - 1] + ' ' + p[0]; }
  function dlong(d) { if (!d) return ''; var p = part(d); return JOURS[new Date(p[0], p[1] - 1, p[2]).getDay()] + ' ' + dfr(d); }
  function heure(h) { if (!h) return ''; var p = String(h).split(':'); return (+p[0]) + ' h' + (p[1] !== '00' ? ' ' + p[1] : ''); }
  function aujourdhui() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  /* « Lomé Flamboyant » → LF ; événement national → JCI */
  function sigle(nom) { return nom ? nom.replace(/^JCI\s+/, '').trim().split(/\s+/).slice(0, 2).map(function (m) { return m.charAt(0).toUpperCase(); }).join('') : 'JCI'; }
  function code(nom, n) { return sigle(nom) + '-' + ('00' + n).slice(-Math.max(3, String(n).length)); }
  function argent(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') + '\u00a0F\u00a0CFA'; }
  function fini(e) { return (e.date_fin || e.date_debut) < aujourdhui(); }
  /* État des inscriptions : { ouvert, texte } */
  function etat(e, pris) {
    var libre = e.places ? Math.max(0, e.places - (pris || 0)) : null, prix = e.tarif ? argent(e.tarif) : 'gratuit';
    if (fini(e)) return { ouvert: false, texte: '' };
    if (!e.inscription) return { ouvert: false, texte: e.tarif ? argent(e.tarif) : '' };
    if (e.date_limite && e.date_limite < aujourdhui()) return { ouvert: false, texte: 'Inscriptions closes' };
    if (libre === 0) return { ouvert: false, texte: 'Complet' };
    return { ouvert: true, texte: (libre !== null ? libre + (libre > 1 ? ' places encore libres' : ' place encore libre') + ' sur ' + e.places + ', ' : 'Sur inscription, ') + prix };
  }
  /* o : { ol: {nom, region} ou null, pris, montrerOl, lien, action, texte } */
  function ligne(e, o) {
    o = o || {}; var p = part(e.date_debut), s = etat(e, o.pris), R = REGIONS[o.ol ? o.ol.region : 'national'] || REGIONS.national;
    var meta = [e.date_fin && e.date_fin !== e.date_debut ? 'jusqu\'au ' + dfr(e.date_fin) : '', heure(e.heure), e.lieu].filter(Boolean).join(', ');
    var txt = o.texte !== undefined ? o.texte : s.texte;
    return '<div class="e-ligne"><div class="e-jour"><strong>' + (p[2] || '') + '</strong><span>' + (COURT[p[1] - 1] || '') + '</span><small>' + p[0] + '</small></div>' +
      '<div class="e-txt"><h3>' + esc(e.titre) + '</h3>' + (o.montrerOl ? '<p class="e-ol"><i style="background:' + R.c + '"></i>' + esc(o.ol ? 'JCI ' + o.ol.nom : 'JCI Togo') + '</p>' : '') +
      (meta ? '<p>' + esc(meta) + '</p>' : '') + (txt ? '<p class="e-etat">' + esc(txt) + '</p>' : '') + '</div>' +
      '<a class="v-btn v-btn--bord" href="' + esc(o.lien || 'evenement.html?id=' + e.id) + '" aria-label="' + esc((o.action || (s.ouvert ? 'S\'inscrire' : 'Voir')) + ' : ' + e.titre) + '">' + esc(o.action || (s.ouvert ? 'S\'inscrire' : 'Voir')) + '</a></div>';
  }
  function places(c, L) {
    var ids = L.filter(function (e) { return e.inscription && e.places; }).map(function (e) { return e.id; });
    if (!ids.length) return Promise.resolve({});
    return c.rpc('places_prises', { p_ids: ids }).then(function (r) { var m = {}; (r.data || []).forEach(function (x) { m[x.evenement_id] = +x.inscrits; }); return m; });
  }
  var COLS = 'id, titre, date_debut, date_fin, heure, lieu, resume, lien, ol_id, national, inscription, places, date_limite, tarif';
  global.JCIEvt = { esc: esc, dfr: dfr, dlong: dlong, heure: heure, aujourdhui: aujourdhui, sigle: sigle, code: code, argent: argent, etat: etat, fini: fini, ligne: ligne, places: places, REGIONS: REGIONS, COLS: COLS };
})(window);
