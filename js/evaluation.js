/* JCI TOGO : évaluation des formations par les participants, lecture par les administrateurs et les formateurs.
   Les droits sont vérifiés dans la base (evaluer_formation, evaluations_synthese, evaluations_formation_detail). */
(function (global) {
  'use strict';
  var POINTS = [
    ['formation', 'La formation', 'Qualité du contenu, utilité, organisation'],
    ['formateur', 'Le formateur', 'Maîtrise du sujet, clarté, animation'],
    ['cadre', 'Le cadre', 'Lieu, salle, matériel, accueil']
  ];
  var MOTS = ['', 'Insuffisant', 'Passable', 'Bien', 'Très bien', 'Excellent'];
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function c() { return JCIAuth.client(); }
  function jour(d) { return d ? new Date(d + 'T00:00:00').toLocaleDateString('fr-FR') : 'Date à préciser'; }
  function note(n) { return n == null ? '–' : String(Number(n)).replace('.', ',') + ' / 5'; }

  /* Formulaire. Renvoie une promesse : true si l'évaluation a été enregistrée. */
  function ouvrir(f) {
    var uid = JCIAuth.getSession().userId;
    return c().from('evaluations_formation').select('*').eq('formation_id', f.id).eq('user_id', uid).maybeSingle().then(function (r) {
      var e = r.data || {};
      return new Promise(function (fin) {
        var d = document.createElement('dialog'), ok = false; d.className = 'evl'; d.setAttribute('aria-labelledby', 'evlTitre');
        d.innerHTML = '<form novalidate><div class="evl__tete"><h2 id="evlTitre">Évaluer la formation</h2><button type="button" class="evl__fermer" aria-label="Fermer"><i class="ic ic-x" aria-hidden="true"></i></button></div>' +
          '<p class="evl__sujet">' + esc(f.titre || 'Formation') + (f.date_prevue ? ', ' + jour(f.date_prevue) : '') + '</p>' +
          POINTS.map(function (p) {
            var k = p[0], v = e['note_' + k] || 0;
            return '<fieldset class="evl__point"><legend>' + p[1] + '</legend><p>' + p[2] + '</p><div class="evl__notes">' +
              [1, 2, 3, 4, 5].map(function (n) { return '<label' + (n <= v ? ' class="on"' : '') + '><input type="radio" name="n_' + k + '" value="' + n + '"' + (n === v ? ' checked' : '') + ' aria-label="' + n + ' sur 5, ' + MOTS[n] + '"><i class="ic ic-star-plein" aria-hidden="true"></i></label>'; }).join('') +
              '<span class="evl__mot">' + (MOTS[v] || '') + '</span></div><textarea name="c_' + k + '" rows="2" maxlength="1500" placeholder="Votre commentaire (facultatif)" aria-label="Commentaire : ' + p[1].toLowerCase() + '">' + esc(e['com_' + k]) + '</textarea></fieldset>';
          }).join('') +
          '<p class="evl__info">Vos réponses sont lues par les administrateurs et par les formateurs de cette formation. Les formateurs ne voient pas votre nom.</p>' +
          '<div class="evl__bas"><span role="status"></span><button type="submit" class="evl__btn">Enregistrer</button></div></form>';
        document.body.appendChild(d);
        var fo = d.querySelector('form'), msg = d.querySelector('[role=status]');
        d.addEventListener('change', function (ev) {
          if (ev.target.type !== 'radio') return; msg.textContent = ''; var v = +ev.target.value, z = ev.target.closest('.evl__notes');
          z.querySelectorAll('label').forEach(function (l, i) { l.classList.toggle('on', i < v); }); z.querySelector('.evl__mot').textContent = MOTS[v];
        });
        d.querySelector('.evl__fermer').addEventListener('click', function () { d.close(); });
        d.addEventListener('close', function () { d.remove(); fin(ok); });
        fo.addEventListener('submit', function (ev) {
          ev.preventDefault();
          var p = { p_formation: f.id }, manque = false;
          POINTS.forEach(function (x) { var i = fo.querySelector('[name=n_' + x[0] + ']:checked'); if (!i) manque = true; else p['p_note_' + x[0]] = +i.value; p['p_com_' + x[0]] = fo.elements['c_' + x[0]].value.trim(); });
          msg.style.color = '#B91C1C';
          if (manque) { msg.textContent = 'Donnez une note aux trois points.'; return; }
          var b = fo.querySelector('.evl__btn'); b.disabled = true; msg.style.color = ''; msg.textContent = 'Enregistrement…';
          c().rpc('evaluer_formation', p).then(function (r2) {
            b.disabled = false;
            if (r2.error) { msg.style.color = '#B91C1C'; msg.textContent = r2.error.message; return; }
            ok = true; d.close();
          });
        });
        d.showModal();
      });
    });
  }

  /* Lecture : une ligne par formation évaluée, dépliable. Renvoie le nombre de formations. */
  function afficher(zone, vide) {
    return c().rpc('evaluations_synthese').then(function (r) {
      if (r.error) { zone.innerHTML = '<p class="evs__vide">Chargement impossible : ' + esc(r.error.message) + '</p>'; return 0; }
      var l = r.data || [];
      zone.innerHTML = l.length ? l.map(function (f) {
        return '<details class="evs" data-evs="' + f.formation_id + '"><summary><span class="evs__nom"><strong>' + esc(f.titre || 'Formation') + '</strong><small>' + jour(f.date_prevue) + (f.ol ? ' · ' + esc(f.ol === 'INF' ? 'INF' : 'JCI ' + f.ol) : '') + (f.formateurs ? ' · ' + esc(f.formateurs) : '') + '</small></span>' +
          '<span class="evs__moy"><span>Formation <b>' + note(f.moy_formation) + '</b></span><span>Formateur <b>' + note(f.moy_formateur) + '</b></span><span>Cadre <b>' + note(f.moy_cadre) + '</b></span><span>' + f.nombre + ' avis</span></span></summary><div class="evs__liste">Chargement…</div></details>';
      }).join('') : '<p class="evs__vide">' + esc(vide || 'Aucune évaluation pour le moment.') + '</p>';
      zone.querySelectorAll('[data-evs]').forEach(function (d) {
        d.addEventListener('toggle', function () {
          if (!d.open || d.dataset.lu) return; d.dataset.lu = '1'; var z = d.querySelector('.evs__liste');
          c().rpc('evaluations_formation_detail', { p_formation: +d.dataset.evs }).then(function (q) {
            if (q.error) { d.dataset.lu = ''; z.textContent = q.error.message; return; }
            z.innerHTML = (q.data || []).map(function (a) {
              return '<article class="evs__avis"><h4>' + esc(a.participant || 'Participant') + (a.participant ? ' <small>' + jour(a.le) + '</small>' : '') + '</h4>' + POINTS.map(function (p) {
                return '<p><span>' + p[1] + ' <b>' + note(a['note_' + p[0]]) + '</b></span>' + (a['com_' + p[0]] ? esc(a['com_' + p[0]]).replace(/\n/g, '<br>') : '') + '</p>';
              }).join('') + '</article>';
            }).join('');
          });
        });
      });
      return l.length;
    });
  }
  global.JCIEval = { ouvrir: ouvrir, afficher: afficher };
})(window);
