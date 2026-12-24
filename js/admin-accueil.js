/* JCI TOGO : administration de la page d'accueil, des photos du site et des événements (niveau 4 et plus) */
(function (global) {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var STOCK = {}, fait = false;
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function c() { return JCIAuth.client(); }
  function dire(el, t, ok) { el.style.color = ok === true ? '#15803D' : ok === false ? '#B91C1C' : 'var(--text-soft)'; el.textContent = t; }

  var envoyer = JCIPhoto.envoyer;
  function enregistrer(v) { return c().rpc('maj_contenu_site', { p_valeurs: v }).then(function (r) { if (r.error) throw r.error; }); }

  /* ── Page d'accueil ── */
  function photos() {
    $('acPhoto').src = STOCK['accueil.photo'] || 'assets/img/accueil.jpg';
    var p = STOCK['accueil.photo_president']; $('acPres').hidden = !p; $('acPresVide').hidden = !!p; if (p) $('acPres').src = p;
  }
  function champs() {
    $('acChamps').innerHTML = JCI_CONTENU.ACCUEIL.map(function (f) {
      var v = esc(STOCK[f.cle] !== undefined ? STOCK[f.cle] : f.defaut);
      return f.type === 'court' ? '<label>' + esc(f.libelle) + '<input data-ac="' + f.cle + '" maxlength="' + f.max + '" value="' + v + '"></label>'
        : '<label class="pub-full">' + esc(f.libelle) + '<textarea data-ac="' + f.cle + '" maxlength="' + f.max + '" rows="' + (f.type === 'long' ? 2 : 9) + '">' + v + '</textarea></label>';
    }).join('');
  }
  function charger(tout) {
    return c().from('contenu_site').select('cle, valeur').like('cle', 'accueil.%').then(function (r) {
      if (r.error) { dire($('acMsg'), 'Chargement impossible : ' + r.error.message, false); return; }
      STOCK = {}; (r.data || []).forEach(function (x) { STOCK[x.cle] = x.valeur; });
      photos(); if (tout) champs();
    });
  }
  $('acCard').addEventListener('change', function (e) {
    var k = e.target.getAttribute('data-photo'), f = e.target.files && e.target.files[0]; if (!k || !f) return;
    var m = $('acPhotoMsg'); dire(m, 'Envoi de la photo…');
    envoyer(f, 'accueil', k === 'accueil.photo' ? 2000 : 900).then(function (u) { var v = {}; v[k] = u; return enregistrer(v); })
      .then(function () { dire(m, 'Photo enregistrée. Elle est visible sur le site.', true); return charger(); })
      .catch(function (err) { dire(m, 'Photo non enregistrée : ' + err.message, false); });
    e.target.value = '';
  });
  $('acCard').addEventListener('click', function (e) {
    var b = e.target.closest('[data-photo-retour]'); if (!b) return;
    var k = b.getAttribute('data-photo-retour'), v = {}, m = $('acPhotoMsg'); v[k] = '';
    if (!STOCK[k]) { dire(m, 'Rien à changer.'); return; }
    enregistrer(v).then(function () { dire(m, 'C\'est fait.', true); return charger(); }).catch(function (err) { dire(m, 'Erreur : ' + err.message, false); });
  });
  $('acEnregistrer').addEventListener('click', function () {
    var envoi = {}, n = 0, m = $('acMsg'), b = this;
    document.querySelectorAll('[data-ac]').forEach(function (i) {
      var k = i.getAttribute('data-ac'), v = i.value.trim(), d = JCI_CONTENU.DEFAUTS[k].trim(), s = STOCK[k];
      if (v === '' || v === d) { if (s !== undefined) { envoi[k] = ''; n++; } } else if (v !== s) { envoi[k] = v; n++; }
    });
    if (!n) { dire(m, 'Aucune modification.'); return; }
    b.disabled = true; dire(m, 'Enregistrement…');
    enregistrer(envoi).then(function () { dire(m, 'Page d\'accueil mise à jour.', true); return charger(true); })
      .catch(function (err) { dire(m, 'Enregistrement impossible : ' + err.message, false); }).then(function () { b.disabled = false; });
  });

  /* ── Réseaux sociaux de la page Contact ── */
  var RS = {};
  function chargerReseaux() {
    return c().from('contenu_site').select('cle, valeur').like('cle', 'contact.%').then(function (r) {
      if (r.error) { dire($('rsMsg'), 'Chargement impossible : ' + r.error.message, false); return; }
      RS = {}; (r.data || []).forEach(function (x) { RS[x.cle] = x.valeur; });
      $('rsChamps').innerHTML = JCI_CONTENU.RESEAUX.map(function (x) {
        return '<label><span><i class="ic ic-' + x[2] + '" aria-hidden="true"></i> ' + x[1] + '</span><input type="url" data-rs="' + x[0] + '" maxlength="300" placeholder="' + esc(x[3]) + '" value="' + esc(RS[x[0]] || '') + '"></label>';
      }).join('');
    });
  }
  $('rsEnregistrer').addEventListener('click', function () {
    var envoi = {}, n = 0, faux = '', m = $('rsMsg'), b = this;
    document.querySelectorAll('[data-rs]').forEach(function (i) {
      var k = i.getAttribute('data-rs'), v = i.value.trim();
      if (v && !/^[a-z]+:\/\//i.test(v)) v = 'https://' + v;
      v = v.replace(/^http:\/\//i, 'https://');
      if (v && !/^https:\/\/[^\s\/]+\.[^\s]+$/i.test(v)) { faux = faux || JCI_CONTENU.RESEAUX.filter(function (x) { return x[0] === k; })[0][1]; return; }
      if (v !== (RS[k] || '')) { envoi[k] = v; n++; }
    });
    if (faux) { dire(m, 'Le lien ' + faux + ' n\'est pas une adresse valide.', false); return; }
    if (!n) { dire(m, 'Aucune modification.'); return; }
    b.disabled = true; dire(m, 'Enregistrement…');
    enregistrer(envoi).then(function () { dire(m, 'Page Contact mise à jour.', true); return chargerReseaux(); })
      .catch(function (err) { dire(m, 'Enregistrement impossible : ' + err.message, false); }).then(function () { b.disabled = false; });
  });

  /* ── Photo d'une actualité ── */
  function vueActu(u) { $('aImg').value = u; $('aImgVue').hidden = !u; if (u) $('aImgVue').src = u; $('aImgRetirer').hidden = !u; }
  $('aFichier').addEventListener('change', function () {
    var f = this.files[0]; if (!f) return; this.value = '';
    var b = $('actuForm').querySelector('[type=submit]'); b.disabled = true; dire($('aMsg'), 'Envoi de la photo…');
    envoyer(f, 'actualites', 1400).then(function (u) { vueActu(u); dire($('aMsg'), 'Photo prête. Cliquez sur « Enregistrer ».', true); })
      .catch(function (err) { dire($('aMsg'), 'Photo non envoyée : ' + err.message, false); }).then(function () { b.disabled = false; });
  });
  $('aImgRetirer').addEventListener('click', function () { vueActu(''); });

  global.JCI_ACCUEIL = { vueActu: vueActu };
  document.addEventListener('jci:auth', function (e) {
    var ok = !!(e.detail && e.detail.role >= 4); $('acCard').hidden = $('evCard').hidden = $('rsCard').hidden = !ok;
    if (ok && !fait) { fait = true; charger(true); chargerReseaux(); }
  });
})(window);
