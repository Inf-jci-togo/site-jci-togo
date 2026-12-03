/* ═══════════════════════════════════════════════════════════
   JCI TOGO — Organes : CDL des OL, Bureau de l'INF, CDN, Commission
   Catalogue des postes (libellés, postes multiples, domaines/zones)
   + rendu public d'une composition.
   ═══════════════════════════════════════════════════════════ */
(function (global) {
  'use strict';
  var NOMS = {
    ol: 'Comité Directeur Local',
    inf: 'Bureau de l\'Institut National de Formation',
    cdn: 'Comité Directeur National',
    commission: 'Commission Nationale de Certification'
  };
  var COURTS = { ol: 'CDL', inf: 'Bureau INF', cdn: 'CDN', commission: 'Commission' };
  /* multiple : plusieurs titulaires possibles ; type : 'domaines' | 'zones' | 'intitule' */
  var POSTES = {
    ol: [
      { code: 'pl', label: 'Président(e)', fixe: true },
      { code: 'vpe', label: 'Vice-Président(e) Exécutif(ve)' },
      { code: 'sg', label: 'Secrétaire Général(e)' },
      { code: 'tg', label: 'Trésorier(ère) Général(e)' },
      { code: 'cj', label: 'Conseiller(ère) Juridique' },
      { code: 'ipp', label: 'Immediate Past President' },
      { code: 'vp_domaine', label: 'Vice-Président(e) de domaine', multiple: true, type: 'domaines', ajouter: 'Ajouter un VP de domaine' },
      { code: 'directeur', label: 'Directeur(rice)', multiple: true, type: 'intitule', ajouter: 'Ajouter un Directeur' },
      { code: 'assistant', label: 'Assistant(e)', multiple: true, type: 'intitule', ajouter: 'Ajouter un Assistant' }
    ],
    inf: [
      { code: 'dinf', label: 'Directeur(rice) de l\'INF (DINF)' },
      { code: 'sg', label: 'Secrétaire Général(e)' },
      { code: 'tg', label: 'Trésorier(ère) Général(e)' },
      { code: 'ipdinf', label: 'Immediate Past DINF (IPDINF)' },
      { code: 'juridique', label: 'Responsable Juridique' },
      { code: 'responsable', label: 'Responsable', multiple: true, type: 'intitule', ajouter: 'Ajouter un responsable' }
    ],
    cdn: [
      { code: 'pn', label: 'Président(e) National(e)' },
      { code: 'vpen', label: 'Vice-Président(e) Exécutif(ve) National(e)' },
      { code: 'dnp', label: 'Deputy National President' },
      { code: 'sgn', label: 'Secrétaire Général(e) National(e)' },
      { code: 'tgn', label: 'Trésorier(ère) Général(e) National(e)' },
      { code: 'cjg', label: 'Conseiller(ère) Juridique Général(e)' },
      { code: 'ipp', label: 'Immediate Past National President' },
      { code: 'vpn_zone', label: 'Vice-Président(e) National(e) de Zone', multiple: true, type: 'zones', ajouter: 'Ajouter un VPN de Zone' },
      { code: 'directeur', label: 'Directeur(rice)', multiple: true, type: 'intitule', ajouter: 'Ajouter un Directeur' },
      { code: 'assistant', label: 'Assistant(e)', multiple: true, type: 'intitule', ajouter: 'Ajouter un Assistant' }
    ],
    commission: [
      { code: 'president', label: 'Président(e)' },
      { code: 'rapporteur', label: 'Rapporteur(e)' },
      { code: 'membre', label: 'Membre', multiple: true, ajouter: 'Ajouter un membre' }
    ]
  };
  var DOMAINES = { individuel: 'Individuel', communautaire: 'Communautaire', affaires: 'Affaires', internationalisme: 'Internationalisme' };
  var ZONES = { A: 'Zone A', B: 'Zone B', C: 'Zone C', D: 'Zone D' };
  var GRADES = { alpha: 'Fα', local: 'FLα', national: 'FNα', fij: 'FIJ', fis: 'FIS' };

  function poste(organe, code) { return (POSTES[organe] || []).filter(function (p) { return p.code === code; })[0] || { code: code, label: code }; }
  function listeDom(p) { return p.type === 'zones' ? ZONES : p.type === 'domaines' ? DOMAINES : null; }
  /* Libellé complet d'une ligne : « Directeur(rice) Protocole », « VP de domaine — Individuel, Affaires » */
  function libelle(organe, row) {
    var p = poste(organe, row.poste), l = p.label;
    if (p.type === 'intitule' && row.intitule) l = (p.code === 'directeur' ? 'Directeur(rice) ' : p.code === 'assistant' ? 'Assistant(e) ' : 'Responsable ') + row.intitule;
    var d = listeDom(p);
    if (d && row.domaines && row.domaines.length) l += ' — ' + row.domaines.map(function (x) { return d[x] || x; }).join(', ');
    return l;
  }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function initiales(nom) { return String(nom || '?').trim().split(/\s+/).slice(0, 2).map(function (w) { return w.charAt(0); }).join('').toUpperCase(); }
  function ordonner(organe, rows) {
    var ordre = {}; (POSTES[organe] || []).forEach(function (p, i) { ordre[p.code] = i; });
    return rows.slice().sort(function (a, b) { return (ordre[a.poste] - ordre[b.poste]) || ((a.id || 0) - (b.id || 0)); });
  }
  /* Rendu public (cartes avec photo) */
  function rendrePublic(organe, rows) {
    rows = ordonner(organe, rows || []);
    if (!rows.length) return '<p class="org-vide">Composition à venir.</p>';
    return '<div class="org-grille">' + rows.map(function (r) {
      return '<div class="org-carte"><div class="org-av">' + (r.photo_url ? '<img src="' + esc(r.photo_url) + '" alt="" loading="lazy">' : esc(initiales(r.nom))) + '</div>' +
        '<div class="org-nom">' + esc(r.nom || '—') + '</div><div class="org-poste">' + esc(libelle(organe, r)) + '</div>' +
        (r.grade ? '<div class="org-grade">' + esc(GRADES[r.grade] || '') + (r.nif ? ' · NIF ' + esc(r.nif) : '') + '</div>' : '') + '</div>';
    }).join('') + '</div>';
  }
  var CSS = '.org-grille{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:1rem}' +
    '.org-carte{background:#fff;border:1px solid rgba(11,31,58,.1);border-radius:12px;padding:1.1rem .9rem;text-align:center}' +
    '.org-av{width:84px;height:84px;margin:0 auto .7rem;border-radius:50%;background:#0B1F3A;border:3px solid #C4922A;color:#E8C77A;display:flex;align-items:center;justify-content:center;font-family:"Cormorant Garamond",Georgia,serif;font-size:1.5rem;font-weight:700;overflow:hidden}' +
    '.org-av img{width:100%;height:100%;object-fit:cover}' +
    '.org-nom{font-weight:600;color:#0B1F3A;font-size:.92rem;line-height:1.3}' +
    '.org-poste{font-size:.78rem;color:#8A6418;margin-top:.25rem;line-height:1.35}' +
    '.org-grade{font-size:.72rem;color:#6B7280;margin-top:.25rem}' +
    '.org-vide{color:#6B7280;font-size:.88rem;font-style:italic}';
  function injecterCss() {
    if (document.getElementById('org-css')) return;
    var st = document.createElement('style'); st.id = 'org-css'; st.textContent = CSS; document.head.appendChild(st);
  }
  global.JCIOrganes = { NOMS: NOMS, COURTS: COURTS, POSTES: POSTES, DOMAINES: DOMAINES, ZONES: ZONES, GRADES: GRADES,
    poste: poste, listeDom: listeDom, libelle: libelle, ordonner: ordonner, rendrePublic: rendrePublic, injecterCss: injecterCss, esc: esc, initiales: initiales };
})(window);
