/* JCI TOGO : administration de la page d'accueil, des photos du site et des événements (niveau 4 et plus) */
(function (global) {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var STOCK = {}, EV = [], fait = false, BUCKET = 'site';
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function c() { return JCIAuth.client(); }
  function dire(el, t, ok) { el.style.color = ok === true ? '#15803D' : ok === false ? '#B91C1C' : 'var(--text-soft)'; el.textContent = t; }

  /* Réduit la photo dans le navigateur (JPEG, largeur maximale) puis l'envoie. Renvoie son adresse publique. */
  function envoyer(fichier, dossier, max) {
    return new Promise(function (ok, non) {
      if (!/^image\/(jpeg|png|webp)$/.test(fichier.type)) return non(new Error('Choisissez une photo JPEG, PNG ou WebP.'));
      var u = URL.createObjectURL(fichier), im = new Image();
      im.onerror = function () { URL.revokeObjectURL(u); non(new Error('Cette photo ne peut pas être lue.')); };
      im.onload = function () {
        var k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)), cv = document.createElement('canvas');
        cv.width = Math.round(im.naturalWidth * k); cv.height = Math.round(im.naturalHeight * k);
        var x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(im, 0, 0, cv.width, cv.height);
        URL.revokeObjectURL(u);
        cv.toBlob(function (b) { b ? ok(b) : non(new Error('La photo n\'a pas pu être préparée.')); }, 'image/jpeg', 0.85);
      };
      im.src = u;
    }).then(function (blob) {
      var chemin = dossier + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.jpg';
      return c().storage.from(BUCKET).upload(chemin, blob, { contentType: 'image/jpeg', cacheControl: '31536000' }).then(function (r) {
        if (r.error) throw r.error;
        return c().storage.from(BUCKET).getPublicUrl(chemin).data.publicUrl;
      });
    });
  }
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

  /* ── Photo d'une actualité ── */
  function vueActu(u) { $('aImg').value = u; $('aImgVue').hidden = !u; if (u) $('aImgVue').src = u; $('aImgRetirer').hidden = !u; }
  $('aFichier').addEventListener('change', function () {
    var f = this.files[0]; if (!f) return; this.value = '';
    var b = $('actuForm').querySelector('[type=submit]'); b.disabled = true; dire($('aMsg'), 'Envoi de la photo…');
    envoyer(f, 'actualites', 1400).then(function (u) { vueActu(u); dire($('aMsg'), 'Photo prête. Cliquez sur « Enregistrer ».', true); })
      .catch(function (err) { dire($('aMsg'), 'Photo non envoyée : ' + err.message, false); }).then(function () { b.disabled = false; });
  });
  $('aImgRetirer').addEventListener('click', function () { vueActu(''); });

  /* ── Événements ── */
  function evenements() {
    c().from('evenements').select('*').order('date_debut', { ascending: false }).then(function (r) {
      if (r.error) { $('evBody').innerHTML = '<tr><td colspan="4">Erreur : ' + esc(r.error.message) + '</td></tr>'; return; }
      EV = r.data || [];
      $('evBody').innerHTML = EV.length ? EV.map(function (x) {
        return '<tr><td style="white-space:nowrap">' + esc(x.date_debut) + (x.date_fin ? '<br>au ' + esc(x.date_fin) : '') + '</td><td><strong>' + esc(x.titre) + '</strong>' + (x.lieu ? '<br>' + esc(x.lieu) : '') + '</td>' +
          '<td>' + (x.publie ? '<span class="pill pill--green">Publié</span>' : '<span class="pill pill--yellow">Brouillon</span>') + '</td>' +
          '<td><div class="adm-btn-grp"><button class="adm-btn adm-btn--ghost" type="button" data-ev="' + x.id + '">Modifier</button><button class="adm-btn adm-btn--danger" type="button" data-ev-suppr="' + x.id + '">Supprimer</button></div></td></tr>';
      }).join('') : '<tr><td colspan="4" style="padding:1rem;color:var(--text-soft)">Aucun événement.</td></tr>';
    });
  }
  function ouvrir(x) {
    x = x || {}; $('evForm').hidden = false; $('evMsg').textContent = '';
    $('evId').value = x.id || ''; $('evTitre').value = x.titre || ''; $('evDebut').value = x.date_debut || ''; $('evFin').value = x.date_fin || '';
    $('evLieu').value = x.lieu || ''; $('evLien').value = x.lien || ''; $('evResume').value = x.resume || ''; $('evPublie').checked = x.id ? !!x.publie : true; $('evTitre').focus();
  }
  $('evNouveau').addEventListener('click', function () { ouvrir(); });
  $('evAnnuler').addEventListener('click', function () { $('evForm').hidden = true; });
  $('evBody').addEventListener('click', function (e) {
    var m = e.target.closest('[data-ev]'), s = e.target.closest('[data-ev-suppr]');
    if (m) ouvrir(EV.filter(function (x) { return x.id === +m.getAttribute('data-ev'); })[0]);
    if (s && confirm('Supprimer définitivement cet événement ? Pour le retirer seulement du site, décochez plutôt « Publié ».'))
      c().from('evenements').delete().eq('id', +s.getAttribute('data-ev-suppr')).then(function (r) { if (r.error) alert('Erreur : ' + r.error.message); evenements(); });
  });
  $('evForm').addEventListener('submit', function (e) {
    e.preventDefault(); var v = function (i) { return $(i).value.trim(); }, m = $('evMsg');
    var row = { titre: v('evTitre'), date_debut: v('evDebut'), date_fin: v('evFin') || null, lieu: v('evLieu') || null, lien: v('evLien') || null, resume: v('evResume') || null, publie: $('evPublie').checked };
    if (!row.titre || !row.date_debut) { dire(m, 'Le titre et la date de début sont obligatoires.', false); return; }
    if (row.date_fin && row.date_fin < row.date_debut) { dire(m, 'La date de fin doit venir après la date de début.', false); return; }
    if (row.lien && !/^(https?:\/\/|[a-z0-9_-]+\.html)/i.test(row.lien)) { dire(m, 'Le lien doit commencer par https://', false); return; }
    var id = v('evId'), q = id ? c().from('evenements').update(row).eq('id', +id) : c().from('evenements').insert(row);
    q.then(function (r) { if (r.error) { dire(m, 'Erreur : ' + r.error.message, false); return; } $('evForm').hidden = true; evenements(); });
  });

  global.JCI_ACCUEIL = { vueActu: vueActu };
  document.addEventListener('jci:auth', function (e) {
    var ok = !!(e.detail && e.detail.role >= 4); $('acCard').hidden = $('evCard').hidden = !ok;
    if (ok && !fait) { fait = true; charger(true); evenements(); }
  });
})(window);
