/**
 * JCI TOGO — INF · js/commission.js
 * Espace commission : dossiers de changement de grade (avis des membres, décision du DINF)
 * et accès aux modules de formation à étudier.
 */
(function () {
  'use strict';
  var GR = { alpha: 'Formateur Alpha (Fα)', local: 'Formateur Local Alpha (FLα)', national: 'Formateur National Alpha (FNα)', fij: 'Formateur International Junior (FIJ)', fis: 'Formateur International Sénior (FIS)' };
  var SIG = { alpha: 'Fα', local: 'FLα', national: 'FNα', fij: 'FIJ', fis: 'FIS' };
  var VOTE = { favorable: ['Favorable', 'vert'], reserve: ['Réservé', 'jaune'], defavorable: ['Défavorable', 'rouge'], pour: ['Favorable', 'vert'], contre: ['Défavorable', 'rouge'], abstention: ['Abstention', 'gris'] };
  var STATUT = { soumis: ['Nouveau', 'bleu'], en_examen: ['En examen', 'jaune'], approuve: ['Approuvé', 'vert'], refuse: ['Refusé', 'rouge'] };
  var CADRE = { ol_propre: 'Dans son OL', autre_ol: 'Autre OL', hors_jci: 'Hors cadre JCI', etranger: 'International' };
  var S = null, VUE = 'encours', L = [];

  function $(id) { return document.getElementById(id); }
  function c() { return JCIAuth.client(); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (x) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[x]; }); }
  function dfr(d) { return d ? new Date(String(d).length <= 10 ? d + 'T00:00:00' : d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : ''; }
  function h(n) { return n == null ? '—' : String(Math.round(n * 10) / 10).replace('.', ',') + ' h'; }
  function pill(x) { return '<span class="mod-pill mod-pill--' + x[1] + '">' + esc(x[0]) + '</span>'; }

  function acces(s) {
    S = s;
    var a = $('comAcces');
    if (!s) {
      a.innerHTML = '<p class="mod-vide">Cet espace est réservé à la commission de certification. <a href="login.html" onclick="try{sessionStorage.setItem(\'jciTogo_returnTo\',\'commission.html\')}catch(e){}">Connectez-vous</a>.</p>';
      return;
    }
    if (!(s.commission || s.role >= 5)) {
      a.innerHTML = '<p class="mod-vide">Cet espace est réservé aux membres de la commission nationale de certification et à la Direction de l\'INF.</p>';
      return;
    }
    a.hidden = true; $('comEspace').hidden = false;
    if (s.role >= 5 && !s.commission) $('comSub').textContent = 'Vous voyez les avis des membres de la commission. En tant que Direction de l\'INF, vous décidez : le grade du formateur est mis à jour dès l\'approbation.';
    charger();
    c().rpc('modules_commission').then(function (r) {
      var n = (r.data || []).filter(function (m) { return m.statut === 'soumis' || m.statut === 'en_examen'; }).length;
      $('stModules').textContent = r.error ? '—' : n;
      $('cntModules').textContent = n; $('cntModules').hidden = !n;
    });
  }

  function charger() {
    c().rpc('dossiers_commission', { p_tous: true }).then(function (r) {
      if (r.error) { $('comListe').innerHTML = '<p class="mod-vide">' + esc(r.error.message) + '</p>'; return; }
      L = r.data || [];
      var enCours = L.filter(function (d) { return d.statut === 'soumis' || d.statut === 'en_examen'; });
      var aVoter = enCours.filter(function (d) { return !d.est_mien && !(d.votes || []).some(function (v) { return v.moi; }); });
      $('stDossiers').textContent = enCours.length;
      $('stAVoter').textContent = S.commission ? aVoter.length : '—';
      $('cntEnCours').textContent = enCours.length; $('cntEnCours').hidden = !enCours.length;
      afficher();
    });
  }

  /* Conditions du grade visé et niveau de remplissage (même calcul que la page Certification) */
  function barre(v, min) {
    var pc = min ? Math.min(100, Math.round((v / min) * 100)) : 100, ok = v >= min;
    return '<div class="com-barre"><span style="width:' + pc + '%;background:' + (ok ? '#16A34A' : '#C4922A') + '"></span></div>';
  }
  function ligneCond(ok, libelle, detail, barreHtml) {
    var ic = ok === true ? '<span class="com-ic com-ic--ok" title="Remplie">✓</span>' : ok === false ? '<span class="com-ic com-ic--non" title="Non remplie">✕</span>' : '<span class="com-ic com-ic--av" title="À vérifier">?</span>';
    return '<div class="com-cond">' + ic + '<div class="com-cond__txt"><div>' + libelle + '</div>' + (detail ? '<div class="com-cond__det">' + detail + '</div>' : '') + (barreHtml || '') + '</div></div>';
  }
  function conditions(d) {
    var R = window.JCI_REGLES; if (!R) return '';
    var cible = R.grade(d.grade_vise); if (!cible) return '';
    var C = R.compter(d.grade_actuel, d.grade_depuis, d.historique || []);
    var next = C.next && C.next.cle === cible.cle ? C.next : cible;
    var lignes = [], ok = 0, verifiables = 0;
    function compte(v) { if (v === true || v === false) { verifiables++; if (v) ok++; } }
    if (next.categories && next.categories.length) next.categories.forEach(function (c) {
      if (C.heures[c.cle] == null) { lignes.push(ligneCond(null, esc(c.libelle) + ' : ' + c.min + ' ' + esc(c.unite || 'h'), 'À vérifier dans les pièces du dossier')); return; }
      var v = C.heures[c.cle], r = v >= c.min; compte(r);
      lignes.push(ligneCond(r, esc(c.libelle), '<strong>' + h(v) + '</strong> sur ' + c.min + ' h exigées' + (c.plafondParFormation ? ' (plafond ' + c.plafondParFormation + ' h par formation)' : ''), barre(v, c.min)));
      if (c.cadresMin) { var n = C.cadres[c.cle] || 0, r2 = n >= c.cadresMin; compte(r2); lignes.push(ligneCond(r2, 'Structures d\'accueil différentes (hors cadre JCI)', '<strong>' + n + '</strong> sur ' + c.cadresMin + ' exigées')); }
      if (c.paysMin) { var np = C.pays[c.cle] || 0, r3 = np >= c.paysMin; compte(r3); lignes.push(ligneCond(r3, 'Pays différents (à l\'étranger, cadre JCI)', '<strong>' + np + '</strong> sur ' + c.paysMin + ' exigés')); }
    });
    if (next.heures && !(next.categories || []).some(function (c) { return c.cle === 'total'; })) { var rt = C.total >= next.heures; compte(rt); lignes.unshift(ligneCond(rt, '<strong>Total des heures validées</strong>', '<strong>' + h(C.total) + '</strong> sur ' + next.heures + ' h exigées · ' + (C.vises || []).length + ' rapport(s) visé(s) depuis le grade actuel', barre(C.total, next.heures))); }
    if (next.delaiMois) {
      var mois = d.grade_depuis ? Math.floor((Date.now() - new Date(d.grade_depuis + 'T00:00:00').getTime()) / (30.44 * 864e5)) : null;
      var rd = mois == null ? null : mois >= next.delaiMois; compte(rd);
      lignes.push(ligneCond(rd, next.delaiMois + ' mois minimum dans le grade actuel', mois == null ? 'Date d\'obtention du grade actuel non renseignée' : '<strong>' + mois + ' mois</strong> depuis le ' + dfr(d.grade_depuis)));
    }
    var rc = !!d.cotisation_a_jour; compte(rc);
    lignes.push(ligneCond(rc, 'Cotisation de l\'année à jour', rc ? 'À jour' : 'Non à jour'));
    if (next.formation) lignes.push(ligneCond(null, 'Formation requise : ' + esc(next.formation), 'À vérifier dans les pièces du dossier'));
    (next.exigences || []).forEach(function (x) { if (!/mois minimum/i.test(x)) lignes.push(ligneCond(null, esc(x), 'À vérifier dans les pièces du dossier')); });
    var res = verifiables ? ok + ' sur ' + verifiables + ' conditions vérifiables remplies' : '';
    return '<div class="com-conds"><div class="com-conds__head"><h3>Conditions d\'accès au grade ' + esc(next.nom + ' (' + next.sigle + ')') + '</h3>' +
      (res ? '<span class="mod-pill mod-pill--' + (ok === verifiables ? 'vert' : 'jaune') + '">' + res + '</span>' : '') + '</div>' +
      (d.grade_fiche && d.grade_fiche !== d.grade_actuel ? '<p class="com-cond__det" style="margin:0 0 .5rem">Attention : le grade enregistré sur la fiche (' + esc(SIG[d.grade_fiche] || d.grade_fiche) + ') diffère du grade indiqué dans le dossier.</p>' : '') +
      '<div class="com-conds__grid">' + lignes.join('') + '</div>' +
      '<p class="com-cond__det" style="margin:.6rem 0 0">Calcul automatique à partir de tous les rapports visés depuis le grade actuel, avec les plafonds du Programme. Les points marqués « ? » se vérifient dans les pièces.</p></div>';
  }

  function carte(d) {
    var enCours = d.statut === 'soumis' || d.statut === 'en_examen';
    var jours = d.soumis_le ? Math.floor((Date.now() - new Date(d.soumis_le).getTime()) / 864e5) : null;
    var votes = d.votes || [], mien = votes.filter(function (v) { return v.moi; })[0];
    var compte = { favorable: 0, reserve: 0, defavorable: 0 };
    votes.forEach(function (v) { var k = v.vote === 'pour' ? 'favorable' : v.vote === 'contre' ? 'defavorable' : v.vote; if (compte[k] != null) compte[k]++; });
    var rap = d.rapports || [];
    var html = '<article class="com-dossier" id="dossier-' + d.id + '">' +
      '<div class="com-dossier__top"><div>' +
        '<div class="com-nom">' + esc(d.nom || 'NIF ' + d.nif) + '</div>' +
        '<div class="com-meta">' + (d.ol ? 'JCI ' + esc(d.ol) + ' · ' : '') + 'NIF ' + esc(d.nif) + (d.soumis_le ? ' · déposé le ' + dfr(d.soumis_le) + (enCours && jours != null ? ' (il y a ' + jours + ' jour' + (jours > 1 ? 's' : '') + ')' : '') : '') + '</div>' +
        '<div class="com-grade">' + esc(SIG[d.grade_actuel] || d.grade_actuel) + ' → ' + esc(GR[d.grade_vise] || d.grade_vise) + '</div>' +
      '</div>' + pill(STATUT[d.statut] || [d.statut, 'gris']) + '</div>' +
      conditions(d) +
      '<div class="com-grid"><div class="com-bloc">' +
        '<h3>Rapports joints au dossier · ' + h(d.heures) + '</h3>' +
        (rap.length ? '<table class="com-table"><thead><tr><th>Date</th><th>Formation</th><th>Rôle</th><th>Cadre</th><th>Heures</th></tr></thead><tbody>' +
          rap.map(function (x) { return '<tr><td style="white-space:nowrap">' + dfr(x.date) + '</td><td>' + (x.code ? '<strong>' + esc(x.code) + '</strong> · ' : '') + esc(x.theme || '') + '</td><td>' + esc(x.role || '') + '</td><td>' + esc(CADRE[x.cadre] || x.cadre || '') + '</td><td>' + h(x.heures) + '</td></tr>'; }).join('') +
          '</tbody></table>' : '<p class="mod-vide" style="font-size:.82rem">Aucun rapport joint.</p>') +
        (d.liens ? '<p style="font-size:.82rem;margin:.7rem 0 0"><strong>Pièces :</strong> ' + (/^https?:\/\//.test(d.liens) ? '<a href="' + esc(d.liens) + '" target="_blank" rel="noopener">ouvrir le dossier des pièces ↗</a>' : esc(d.liens)) + '</p>' : '') +
        (d.message ? '<p style="font-size:.82rem;margin:.5rem 0 0"><strong>Message du formateur :</strong> ' + esc(d.message) + '</p>' : '') +
      '</div><div class="com-bloc">' +
        '<h3>Avis de la commission · ' + compte.favorable + ' favorable' + (compte.favorable > 1 ? 's' : '') + ', ' + compte.reserve + ' réservé' + (compte.reserve > 1 ? 's' : '') + ', ' + compte.defavorable + ' défavorable' + (compte.defavorable > 1 ? 's' : '') + '</h3>' +
        (votes.length ? votes.map(function (v) {
          return '<div class="com-vote">' + pill(VOTE[v.vote] || [v.vote, 'gris']) + ' <strong>' + esc(v.nom) + (v.moi ? ' (vous)' : '') + '</strong>' +
            (v.commentaire ? '<br><span style="color:var(--text-soft)">« ' + esc(v.commentaire) + ' »</span>' : '') + '</div>';
        }).join('') : '<p class="mod-vide" style="font-size:.82rem">Aucun avis pour le moment.</p>');
    if (!enCours) {
      html += '<div class="com-decision" style="font-size:.84rem"><strong>Décision :</strong> ' + pill(STATUT[d.statut]) + (d.decision_le ? ' le ' + dfr(d.decision_le) : '') +
        (d.commentaire_commission ? '<br><span style="color:var(--text-soft)">« ' + esc(d.commentaire_commission) + ' »</span>' : '') + '</div>';
    } else if (S.commission) {
      if (d.est_mien) html += '<div class="com-avis" style="font-size:.84rem">C\'est votre propre dossier : vous ne votez pas.</div>';
      else html += '<div class="com-avis"><div style="font-weight:600;font-size:.86rem;color:var(--navy)">' + (mien ? 'Modifier mon avis' : 'Donner mon avis') + '</div>' +
        '<div class="com-choix">' + ['favorable', 'reserve', 'defavorable'].map(function (k) {
          return '<label><input type="radio" name="avis-' + d.id + '" value="' + k + '"' + (mien && (mien.vote === k || (k === 'favorable' && mien.vote === 'pour') || (k === 'defavorable' && mien.vote === 'contre')) ? ' checked' : '') + '> ' + VOTE[k][0] + '</label>';
        }).join('') + '</div>' +
        '<textarea class="mod-comment" data-com="' + d.id + '" rows="2" maxlength="2000" placeholder="Commentaire (obligatoire pour une réserve ou un avis défavorable)">' + esc(mien ? mien.commentaire || '' : '') + '</textarea>' +
        '<div class="mod-actions" style="margin-top:.5rem"><button type="button" class="mod-btn mod-btn--sm" data-voter="' + d.id + '">' + (mien ? 'Mettre à jour mon avis' : 'Enregistrer mon avis') + '</button><span class="mod-msg" data-vmsg="' + d.id + '"></span></div></div>';
    }
    if (enCours && S.role >= 5) {
      html += '<div class="com-decision"><div style="font-weight:600;font-size:.86rem;color:var(--navy);margin-bottom:.4rem">Décision de la Direction de l\'INF</div>' +
        '<textarea class="mod-comment" data-dcom="' + d.id + '" rows="2" maxlength="1000" placeholder="Commentaire au formateur (obligatoire en cas de refus)"></textarea>' +
        '<div class="mod-actions" style="margin-top:.5rem"><button type="button" class="mod-btn mod-btn--sm mod-btn--gold" data-decider="' + d.id + '" data-ok="1">Approuver le changement de grade</button>' +
        '<button type="button" class="mod-btn mod-btn--sm mod-btn--danger" data-decider="' + d.id + '" data-ok="0">Refuser</button><span class="mod-msg" data-dmsg="' + d.id + '"></span></div></div>';
    }
    return html + '</div></div></article>';
  }

  function afficher() {
    var l = L.filter(function (d) { var e = d.statut === 'soumis' || d.statut === 'en_examen'; return VUE === 'encours' ? e : !e; });
    $('comTitre').textContent = VUE === 'encours' ? 'Dossiers de changement de grade à examiner' : 'Dossiers décidés (12 derniers mois)';
    $('comListe').innerHTML = l.length ? l.map(carte).join('') : '<p class="mod-vide">' + (VUE === 'encours' ? 'Aucun dossier à examiner pour le moment.' : 'Aucun dossier décidé ces 12 derniers mois.') + '</p>';
    if (location.hash && /^#dossier-\d+$/.test(location.hash)) { var x = document.querySelector(location.hash); if (x) x.scrollIntoView({ behavior: 'smooth' }); }
  }

  document.querySelectorAll('[data-ctab]').forEach(function (b) {
    b.addEventListener('click', function () {
      VUE = b.getAttribute('data-ctab');
      document.querySelectorAll('[data-ctab]').forEach(function (x) { x.classList.toggle('is-active', x === b); });
      afficher();
    });
  });

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-voter],[data-decider]'); if (!b) return;
    if (b.hasAttribute('data-voter')) {
      var id = b.getAttribute('data-voter'), m = document.querySelector('[data-vmsg="' + id + '"]');
      var ch = document.querySelector('input[name="avis-' + id + '"]:checked'), com = document.querySelector('[data-com="' + id + '"]').value.trim();
      m.style.color = '#B91C1C';
      if (!ch) { m.textContent = 'Choisissez votre avis.'; return; }
      if (ch.value !== 'favorable' && com.length < 3) { m.textContent = 'Expliquez votre avis en commentaire.'; return; }
      b.disabled = true; m.style.color = ''; m.textContent = 'Enregistrement…';
      c().rpc('voter_dossier', { p_id: +id, p_vote: ch.value, p_commentaire: com || null }).then(function (r) {
        b.disabled = false;
        if (r.error) { m.style.color = '#B91C1C'; m.textContent = r.error.message; return; }
        charger();
      });
    } else {
      var did = b.getAttribute('data-decider'), ok = b.getAttribute('data-ok') === '1';
      var dm = document.querySelector('[data-dmsg="' + did + '"]'), dc = document.querySelector('[data-dcom="' + did + '"]').value.trim();
      var d = L.filter(function (x) { return String(x.id) === did; })[0] || {};
      dm.style.color = '#B91C1C';
      if (!ok && dc.length < 3) { dm.textContent = 'Le motif du refus est obligatoire.'; return; }
      if (!confirm(ok ? 'Approuver le passage de ' + (d.nom || '') + ' au grade ' + (GR[d.grade_vise] || '') + ' ?' : 'Refuser ce dossier ?')) return;
      b.disabled = true; dm.style.color = ''; dm.textContent = 'Enregistrement…';
      c().rpc('decider_dossier', { p_id: +did, p_approuve: ok, p_commentaire: dc || null }).then(function (r) {
        b.disabled = false;
        if (r.error) { dm.style.color = '#B91C1C'; dm.textContent = r.error.message; return; }
        charger();
      });
    }
  });

  var fait = false;
  document.addEventListener('jci:auth', function (e) { if (fait && e.detail) return; fait = !!e.detail; acces(e.detail); });
})();
