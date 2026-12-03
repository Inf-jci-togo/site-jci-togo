/**
 * JCI TOGO — INF · js/stats.js
 * Remplace les chiffres de la page par ceux de la base (fonction publique
 * statistiques_publiques). Si la base est injoignable, les chiffres écrits
 * dans la page restent affichés.
 *
 *  data-stat="cle"          → texte remplacé par la valeur (ex. formateurs_actifs)
 *  data-stat-counter="cle"  → compteur animé (met à jour data-counter)
 *  data-stat="annee"        → année des statistiques
 *  [data-ol="slug"]         → cartes OL : .olcard__stat-num (formateurs,
 *                             nationaux et +, formations de l'année)
 */
(function () {
  'use strict';
  function fmt(v) {
    if (typeof v !== 'number') return v;
    return (Math.round(v * 10) / 10).toLocaleString('fr-FR');
  }
  function appliquer(st) {
    document.querySelectorAll('[data-stat]').forEach(function (el) {
      var k = el.getAttribute('data-stat'), v = st[k];
      if (v !== undefined && v !== null) el.textContent = k === 'annee' ? String(v) : fmt(v);
    });
    document.querySelectorAll('[data-stat-counter]').forEach(function (el) {
      var v = st[el.getAttribute('data-stat-counter')];
      if (typeof v !== 'number') return;
      el.dataset.counter = String(Math.round(v));
      // Compteur déjà animé (ou animation désactivée) : on écrit directement
      if (el.textContent.trim() !== '0') el.textContent = Math.round(v) + (el.dataset.suffix || '');
    });
    (st.par_ol || []).forEach(function (o) {
      var card = document.querySelector('.olcard[data-ol="' + o.slug + '"]');
      if (!card) return;
      var nums = card.querySelectorAll('.olcard__stat-num');
      if (nums[0]) nums[0].textContent = o.formateurs;
      if (nums[1]) nums[1].textContent = o.nationaux_et_plus;
      if (nums[2]) nums[2].textContent = o.formations_annee;
      var lbls = card.querySelectorAll('.olcard__stat-lbl');
      if (lbls[2]) lbls[2].textContent = 'Formations ' + st.annee;
      if (o.president) {
        var n = card.querySelector('.olcard__president-name');
        var av = card.querySelector('.olcard__president-avatar');
        if (n) n.textContent = o.president;
        if (av) {
          av.textContent = o.president.trim().split(/\s+/).slice(0, 2).map(function (w) { return w.charAt(0); }).join('').toUpperCase();
          if (o.president_photo) {
            var im = document.createElement('img'); im.src = o.president_photo; im.alt = '';
            im.style.cssText = 'width:100%;height:100%;object-fit:cover;border-radius:50%;display:block';
            im.onerror = function () { im.remove(); };
            av.textContent = ''; av.style.overflow = 'hidden'; av.style.padding = '0'; av.appendChild(im);
          }
        }
        if (n && o.president_nif) {
          var GR = { alpha: 'Formateur Alpha (Fα)', local: 'Formateur Local Alpha (FLα)', national: 'Formateur National Alpha (FNα)', fij: 'Formateur International Junior (FIJ)', fis: 'Formateur International Sénior (FIS)' };
          var d = card.querySelector('.olcard__president-grade');
          if (!d) { d = document.createElement('div'); d.className = 'olcard__president-grade'; d.style.cssText = 'font-size:.72rem;color:var(--gold,#C4922A);font-weight:600;margin-top:.1rem'; n.parentNode.appendChild(d); }
          d.textContent = (GR[o.president_grade] || 'Formateur') + ' · NIF ' + o.president_nif;
        }
      }
    });
  }
  function charger() {
    var c = window.JCIAuth && JCIAuth.client();
    if (!c) return;
    c.rpc('statistiques_publiques').then(function (r) {
      if (!r.error && r.data) appliquer(r.data);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', charger);
  else charger();
})();
