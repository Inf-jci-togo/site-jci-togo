/* JCI TOGO : espace de gestion d'une OL (Président, Secrétaire Général) et du national (niveau 4 et plus).
   Les droits sont vérifiés par la base ; cette page ne fait qu'afficher ce qu'elle renvoie. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); }, E = JCIEvt, esc = E.esc;
  var ORGS = [], org = null, role = 0, onglet = 'evt', EV = [], AC = [], pan;
  var TYPES = [['court', 'Texte court'], ['long', 'Texte long'], ['tel', 'Téléphone'], ['mail', 'E-mail'], ['nombre', 'Nombre'], ['date', 'Date'], ['liste', 'Choix dans une liste'], ['cases', 'Plusieurs choix'], ['ouinon', 'Oui ou non']];
  var DEPART = [{ id: 'nom', nom: 'Nom', type: 'court', oblig: true }, { id: 'prenom', nom: 'Prénom', type: 'court', oblig: true }, { id: 'tel', nom: 'Téléphone ou WhatsApp', type: 'tel', oblig: true }, { id: 'mail', nom: 'E-mail', type: 'mail', oblig: false }];
  var AJOUTS = [['Adresse', 'court'], ['Profession', 'court'], ['Formation souhaitée', 'court'], ['Vous êtes', 'liste', ['Membre de la JCI', 'Invité', 'Partenaire']], ['Organisation Locale', 'court'], ['Taille de t-shirt', 'liste', ['S', 'M', 'L', 'XL']], ['Autre information', 'court']];
  function c() { return JCIAuth.client(); }
  function dire(el, t, ok) { if (!el) return; el.className = 'x-msg' + (ok === true ? ' x-msg--ok' : ok === false ? ' x-msg--non' : ''); el.textContent = t; }
  function err(e) { return 'Non enregistré : ' + (e.message || e); }
  function v(id) { return $(id).value.trim(); }
  function moi(q) { return org.id === null ? q.is('ol_id', null) : q.eq('ol_id', org.id); }
  function dossier(k) { return org.id === null ? k : 'ol/' + org.id; }
  function champ(l, h, cl) { return '<label class="' + (cl || '') + '"><span>' + l + '</span>' + h + '</label>'; }
  function inp(id, val, at) { return '<input id="' + id + '" value="' + esc(val == null ? '' : val) + '" ' + (at || 'maxlength="200"') + '>'; }
  function etatNat(x) { return org.id === null ? '' : { non: 'Page de l\'OL seulement', propose: 'Proposé au national', oui: 'Affiché aussi sur le site principal', refuse: 'Laissé à la page de l\'OL par le national' }[x.national]; }
  function puce(x) { return '<span class="x-puce ' + (x.publie ? 'x-puce--ok' : 'x-puce--br') + '">' + (x.publie ? 'Visible' : 'Brouillon') + '</span>'; }
  function lireImage(champFichier, dos, max, msg, fait) {
    var f = champFichier.files[0]; champFichier.value = ''; if (!f) return;
    dire(msg, 'Envoi de la photo…');
    JCIPhoto.envoyer(f, dos, max).then(function (u) { dire(msg, 'Photo prête. N\'oubliez pas d\'enregistrer.', true); fait(u); }).catch(function (e) { dire(msg, 'Photo non envoyée : ' + e.message, false); });
  }

  /* ═════ Événements ═════ */
  function chargerEvts() { return moi(c().from('evenements').select('*')).order('date_debut', { ascending: false }).then(function (r) { if (r.error) throw r.error; EV = r.data || []; }); }
  function listeEvts() {
    pan.innerHTML = '<div class="x-tete"><h2>Événements</h2><button class="v-btn" type="button" id="evN">Créer un événement</button></div><div id="evL"><p class="v-vide">Chargement…</p></div>';
    $('evN').onclick = function () { formEvt(); };
    chargerEvts().then(function () {
      if (!$('evL')) return;
      if (!EV.length) { $('evL').innerHTML = '<p class="v-vide">Aucun événement. Créez le premier.</p>'; return; }
      $('evL').innerHTML = EV.map(function (x) {
        return '<div class="x-ligne"><div class="x-ligne__txt"><strong>' + esc(x.titre) + '</strong><span>' + esc(E.dfr(x.date_debut)) + (x.lieu ? ', ' + esc(x.lieu) : '') + '</span><span>' + esc(etatNat(x)) + '</span></div>' + puce(x) +
          '<div class="x-actions"><button type="button" class="x-b" data-mod="' + x.id + '">Modifier</button>' + (x.inscription && org.inscrits ? '<button type="button" class="x-b" data-ins="' + x.id + '">Inscrits</button>' : '') +
          (x.publie ? '<a class="x-b" href="evenement.html?id=' + x.id + '">Voir</a>' : '') + '<button type="button" class="x-b x-b--non" data-sup="' + x.id + '">Supprimer</button></div></div>';
      }).join('');
    }).catch(function (e) { $('evL').innerHTML = '<p class="v-vide">Chargement impossible : ' + esc(e.message) + '</p>'; });
    $('evL').onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return; var g = function (k) { var i = +b.getAttribute(k); return i && EV.filter(function (x) { return x.id === i; })[0]; }, x;
      if ((x = g('data-mod'))) formEvt(x);
      else if ((x = g('data-ins'))) { choixEvt = x.id; aller('ins'); }
      else if ((x = g('data-sup')) && confirm('Supprimer « ' + x.titre + ' » ? La liste de ses inscrits sera aussi effacée, sans retour possible. Pour le retirer seulement du site, passez-le en brouillon.'))
        c().from('evenements').delete().eq('id', x.id).then(function (r) { if (r.error) alert(err(r.error)); listeEvts(); });
    };
  }
  function formEvt(x) {
    var nouveau = !x, image = x && x.image_url || '', F = JSON.parse(JSON.stringify(x ? x.formulaire : DEPART)), n0 = 0;
    x = x || { inscription: true, publie: true, national: 'propose', tarif: 0 };
    pan.innerHTML = '<form class="x-form" id="evF" novalidate><div class="x-tete"><h2>' + (nouveau ? 'Créer un événement' : 'Modifier l\'événement') + '</h2><button type="button" class="v-btn v-btn--bord" id="evR">Retour à la liste</button></div>' +
      '<section><h3>1. L\'événement</h3><div class="x-grille">' + champ('Titre', inp('fT', x.titre), 'x-2') + champ('Date', inp('fD', x.date_debut, 'type="date"')) + champ('Heure', inp('fH', (x.heure || '').slice(0, 5), 'type="time"')) +
      champ('Date de fin <small>(si plusieurs jours)</small>', inp('fDf', x.date_fin, 'type="date"')) + champ('Lieu', inp('fL', x.lieu), 'x-2') + champ('Lien de localisation ou d\'information <small>(facultatif)</small>', inp('fLi', x.lien, 'maxlength="300" placeholder="https://…"'), 'x-2') +
      champ('Description', '<textarea id="fDe" rows="4" maxlength="6000">' + esc(x.description || x.resume || '') + '</textarea>', 'x-tout') +
      '<div class="x-tout x-image"><img id="fI" alt="Affiche" ' + (image ? 'src="' + esc(image) + '"' : 'hidden') + '><label class="v-btn v-btn--bord">Choisir une affiche<input type="file" id="fIf" accept="image/jpeg,image/png,image/webp" class="x-cache"></label><button type="button" class="x-b" id="fIr" ' + (image ? '' : 'hidden') + '>Retirer l\'affiche</button><span id="fIm" role="status"></span></div></div></section>' +
      '<section><h3>2. Les conditions d\'inscription</h3><label class="e-case"><input type="checkbox" id="fIn" ' + (x.inscription ? 'checked' : '') + '> <span>Inscription en ligne, ouverte à tous</span></label><div class="x-grille" id="fCo">' +
      champ('Nombre de places <small>(vide : sans limite)</small>', inp('fP', x.places, 'inputmode="numeric" maxlength="6"')) + champ('Date limite <small>(facultatif)</small>', inp('fDl', x.date_limite, 'type="date"')) + champ('Tarif en F CFA <small>(0 si gratuit)</small>', inp('fTa', x.tarif || 0, 'inputmode="numeric" maxlength="9"')) +
      champ('Consignes de paiement <small>(visibles du public)</small>', inp('fC', x.consignes, 'maxlength="600" placeholder="Numéro Mobile Money, nom du titulaire"'), 'x-2') + '</div></section>' +
      '<section id="fBloc"><h3>3. Le formulaire</h3><p>Ajoutez les informations que vous voulez et nommez-les comme vous le souhaitez. L\'aperçu change en même temps.</p><div class="x-compo"><div><div id="fCh"></div><p class="x-aj">Ajouter</p><div class="x-ajouts">' +
      AJOUTS.map(function (a, i) { return '<button type="button" class="x-b" data-aj="' + i + '">+ ' + esc(a[0]) + '</button>'; }).join('') + '</div></div><aside aria-label="Aperçu du formulaire"><strong>Ce que verra le public</strong><div id="fAp"></div><span class="v-btn">Envoyer mon inscription</span></aside></div></section>' +
      '<section class="x-fin">' + (org.id === null ? '' : x.national === 'oui' ? '<p>Le national affiche déjà cet événement sur le site principal.</p>' : x.national === 'refuse' ? '<p>Le national laisse cet événement sur la page de l\'OL.</p>' :
        '<label class="e-case"><input type="checkbox" id="fN" ' + (x.national === 'propose' ? 'checked' : '') + '> <span><strong>Proposer aussi pour la page Événements du site</strong><br>Visible tout de suite sur la page de l\'OL, et sur le site principal après accord du national.</span></label>') +
      '<div class="x-actions"><button type="button" class="v-btn v-btn--bord" id="fBr">Enregistrer sans publier</button><button type="submit" class="v-btn">Publier</button></div><p id="fM" role="alert"></p></section></form>';
    $('evR').onclick = listeEvts;
    function apercu() {
      $('fAp').innerHTML = F.map(function (f) { return '<div class="x-ap"><span>' + esc(f.nom || 'Sans nom') + (f.oblig ? '' : ' <small>(facultatif)</small>') + '</span><div class="' + (f.type === 'long' ? 'x-ap--long' : '') + '">' + esc(f.choix ? f.choix.join(', ') : f.type === 'ouinon' ? 'Oui, Non' : f.type === 'date' ? 'jj/mm/aaaa' : '') + '</div></div>'; }).join('');
    }
    function champs() {
      $('fCh').innerHTML = F.map(function (f, i) {
        var fixe = f.id === 'nom';
        return '<div class="x-champ" data-i="' + i + '"><input data-k="nom" aria-label="Nom de l\'information" maxlength="120" value="' + esc(f.nom) + '"><select data-k="type" aria-label="Type de réponse"' + (fixe ? ' disabled' : '') + '>' + TYPES.map(function (t) { return '<option value="' + t[0] + '"' + (t[0] === f.type ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('') + '</select>' +
          '<label class="e-case"><input type="checkbox" data-k="oblig"' + (f.oblig ? ' checked' : '') + (fixe ? ' disabled' : '') + '> <span>Obligatoire</span></label><div class="x-actions"><button type="button" class="x-b" data-d="-1" aria-label="Monter ' + esc(f.nom) + '"' + (i ? '' : ' disabled') + '>↑</button><button type="button" class="x-b" data-d="1" aria-label="Descendre ' + esc(f.nom) + '"' + (i < F.length - 1 ? '' : ' disabled') + '>↓</button>' +
          (fixe ? '<small>Toujours demandé</small>' : '<button type="button" class="x-b x-b--non" data-d="0" aria-label="Retirer ' + esc(f.nom) + '">Retirer</button>') + '</div>' +
          (f.choix ? '<label class="x-tout">Choix proposés, séparés par des virgules<input data-k="choix" maxlength="1500" value="' + esc(f.choix.join(', ')) + '"></label>' : '') + '</div>';
      }).join(''); apercu();
    }
    champs();
    $('fCh').oninput = function (e) {
      var d = e.target.closest('[data-i]'), k = e.target.getAttribute('data-k'); if (!d || !k) return; var f = F[+d.getAttribute('data-i')];
      if (k === 'oblig') f.oblig = e.target.checked;
      else if (k === 'choix') f.choix = e.target.value.split(',').map(function (t) { return t.trim(); }).filter(function (t, i, L) { return t && L.indexOf(t) === i; });
      else if (k === 'type') { f.type = e.target.value; if (f.type === 'liste' || f.type === 'cases') f.choix = f.choix || ['Choix 1', 'Choix 2']; else delete f.choix; champs(); return; }
      else f.nom = e.target.value;
      apercu();
    };
    $('fCh').onclick = function (e) {
      var b = e.target.closest('[data-d]'); if (!b) return; var i = +b.closest('[data-i]').getAttribute('data-i'), d = +b.getAttribute('data-d');
      if (!d) { if (!nouveau && x.inscription && !confirm('Retirer « ' + F[i].nom + ' » ? Les réponses déjà reçues à cette question ne seront plus affichées.')) return; F.splice(i, 1); }
      else { var t = F[i]; F[i] = F[i + d]; F[i + d] = t; }
      champs();
    };
    pan.querySelector('.x-ajouts').onclick = function (e) {
      var b = e.target.closest('[data-aj]'); if (!b) return; if (F.length >= 30) { dire($('fM'), 'Un formulaire contient 30 informations au plus.', false); return; }
      var a = AJOUTS[+b.getAttribute('data-aj')], f = { id: 'c' + Date.now().toString(36) + (n0++), nom: a[0], type: a[1], oblig: false }; if (a[2]) f.choix = a[2].slice();
      F.push(f); champs(); var l = $('fCh').lastElementChild.querySelector('input'); l.focus(); l.select();
    };
    function bascule() { $('fCo').hidden = $('fBloc').hidden = !$('fIn').checked; } $('fIn').onchange = bascule; bascule();
    $('fIf').onchange = function () { lireImage(this, dossier('evenements'), 1600, $('fIm'), function (u) { image = u; $('fI').src = u; $('fI').hidden = $('fIr').hidden = false; }); };
    $('fIr').onclick = function () { image = ''; $('fI').hidden = true; this.hidden = true; };
    function sauver(publie) {
      var m = $('fM'), ent = function (id) { var t = v(id).replace(/\s/g, ''); return t === '' ? null : /^\d+$/.test(t) ? +t : NaN; };
      var row = { titre: v('fT'), date_debut: v('fD'), date_fin: v('fDf') || null, heure: v('fH') || null, lieu: v('fL') || null, lien: v('fLi') || null, description: v('fDe') || null, resume: null, image_url: image || null, publie: publie,
        inscription: $('fIn').checked, places: ent('fP'), date_limite: v('fDl') || null, tarif: ent('fTa') || 0, consignes: v('fC') || null, formulaire: F.map(function (f) { var o = { id: f.id, nom: f.nom.trim(), type: f.type, oblig: !!f.oblig }; if (f.choix) o.choix = f.choix; return o; }) };
      if (!row.titre || !row.date_debut) return dire(m, 'Le titre et la date sont obligatoires.', false);
      if (row.date_fin && row.date_fin < row.date_debut) return dire(m, 'La date de fin doit venir après la date de l\'événement.', false);
      if (row.lien && !/^https?:\/\//i.test(row.lien)) return dire(m, 'Le lien doit commencer par https://', false);
      if (row.places !== null && !(row.places > 0)) return dire(m, 'Le nombre de places doit être un nombre entier.', false);
      if (isNaN(ent('fTa'))) return dire(m, 'Le tarif doit être un nombre entier.', false);
      if (row.date_limite && row.date_limite > (row.date_fin || row.date_debut)) return dire(m, 'La date limite doit venir avant l\'événement.', false);
      if (row.formulaire.some(function (f) { return !f.nom; })) return dire(m, 'Donnez un nom à chaque information du formulaire.', false);
      if (row.formulaire.some(function (f) { return f.choix && !f.choix.length; })) return dire(m, 'Écrivez au moins un choix pour chaque liste.', false);
      if ($('fN')) row.national = $('fN').checked ? 'propose' : 'non';
      if (nouveau) row.ol_id = org.id;
      dire(m, 'Enregistrement…'); pan.querySelectorAll('.x-fin button').forEach(function (b) { b.disabled = true; });
      (nouveau ? c().from('evenements').insert(row) : c().from('evenements').update(row).eq('id', x.id)).then(function (r) {
        if (r.error) { pan.querySelectorAll('.x-fin button').forEach(function (b) { b.disabled = false; }); dire(m, err(r.error), false); return; }
        listeEvts(); scrollTo(0, 0);
      });
    }
    $('evF').onsubmit = function (e) { e.preventDefault(); sauver(true); }; $('fBr').onclick = function () { sauver(false); };
  }

  /* ═════ Inscrits ═════ */
  var choixEvt = null, INS = [];
  function nomInscrit(i) { return [i.reponses.nom, i.reponses.prenom].filter(Boolean).join(' '); }
  function inscrits() {
    pan.innerHTML = '<div class="x-tete"><h2>Inscrits et présences</h2></div><p class="v-vide">Chargement…</p>';
    chargerEvts().then(function () {
      var L = EV.filter(function (x) { return x.inscription; });
      if (!L.length) { pan.lastElementChild.textContent = 'Aucun événement avec inscription pour le moment.'; return; }
      var x = L.filter(function (e) { return e.id === choixEvt; })[0] || L.filter(function (e) { return !E.fini(e); }).pop() || L[0]; choixEvt = x.id;
      pan.innerHTML = '<div class="x-tete"><h2>Inscrits et présences</h2><div class="x-actions"><button type="button" class="v-btn v-btn--bord" id="iA">Ajouter un inscrit</button><button type="button" class="v-btn v-btn--bord" id="iX">Télécharger pour Excel</button></div></div>' +
        '<div class="x-grille">' + champ('Événement', '<select id="iE">' + L.map(function (e) { return '<option value="' + e.id + '"' + (e.id === x.id ? ' selected' : '') + '>' + esc(e.titre + ', ' + E.dfr(e.date_debut)) + '</option>'; }).join('') + '</select>', 'x-2') + champ('Chercher', '<input id="iR" type="search" placeholder="Nom, numéro ou téléphone">') + '</div>' +
        '<form id="iF" class="x-ajout" hidden></form><p id="iM" role="status"></p><p id="iS"></p><div class="x-table"><table><thead id="iH"></thead><tbody id="iB"></tbody></table></div>';
      $('iE').onchange = function () { choixEvt = +this.value; inscrits(); };
      $('iR').oninput = function () { tableau(x); }; $('iX').onclick = function () { exporter(x); }; $('iA').onclick = function () { ajout(x); };
      $('iB').onclick = function (e) {
        var b = e.target.closest('button'); if (!b) return; var i = INS.filter(function (y) { return y.id === +b.getAttribute('data-id'); })[0], k = b.getAttribute('data-k'); if (!i) return;
        if (k === 'sup') { if (confirm('Retirer ' + nomInscrit(i) + ' de la liste ? Ses réponses seront effacées.')) c().from('inscriptions_evenement').delete().eq('id', i.id).then(function (r) { if (r.error) dire($('iM'), err(r.error), false); lire(x); }); return; }
        var maj = {}; maj[k] = !i[k]; b.disabled = true;
        c().from('inscriptions_evenement').update(maj).eq('id', i.id).select('id').then(function (r) { if (r.error || !r.data.length) { b.disabled = false; dire($('iM'), 'Non enregistré. Vérifiez votre connexion.', false); return; } i[k] = maj[k]; dire($('iM'), ''); tableau(x); });
      };
      lire(x);
    }).catch(function (e) { pan.lastElementChild.textContent = 'Chargement impossible : ' + e.message; });
  }
  function lire(x) {
    var T = [], pas = 1000;
    (function suite(d) {
      c().from('inscriptions_evenement').select('*').eq('evenement_id', x.id).order('numero').range(d, d + pas - 1).then(function (r) {
        if (!$('iB') || choixEvt !== x.id) return;
        if (r.error) { dire($('iM'), 'Chargement impossible : ' + r.error.message, false); return; }
        T = T.concat(r.data); if (r.data.length === pas) return suite(d + pas); INS = T; tableau(x);
      });
    })(0);
  }
  function questions(x) { return x.formulaire.filter(function (f) { return f.id !== 'nom' && f.id !== 'prenom'; }); }
  function tableau(x) {
    var Q = questions(x), q = v('iR').toLowerCase(), pay = x.tarif > 0, nb = function (k) { return INS.filter(function (i) { return i[k]; }).length; };
    $('iS').textContent = INS.length + (INS.length > 1 ? ' inscrits' : ' inscrit') + (x.places ? ' sur ' + x.places + ' places' : '') + (pay ? ', ' + nb('paye') + ' paiement(s) reçu(s)' : '') + ', ' + nb('present') + ' présent(s)';
    $('iH').innerHTML = '<tr><th>N°</th><th>Nom et prénom</th>' + (pay ? '<th>Paiement</th>' : '') + '<th>Présence</th>' + Q.map(function (f) { return '<th>' + esc(f.nom) + '</th>'; }).join('') + (pay ? '<th>Référence</th>' : '') + '<th></th></tr>';
    var L = INS.filter(function (i) { return !q || (E.code(org.id === null ? '' : org.nom, i.numero) + ' ' + nomInscrit(i) + ' ' + Object.keys(i.reponses).map(function (k) { return i.reponses[k]; }).join(' ')).toLowerCase().indexOf(q) >= 0; });
    var bt = function (i, k, oui, non) { return '<button type="button" class="x-b ' + (i[k] ? 'x-b--ok' : k === 'paye' ? 'x-b--att' : '') + '" data-id="' + i.id + '" data-k="' + k + '" aria-pressed="' + i[k] + '">' + (i[k] ? oui : non) + '</button>'; };
    $('iB').innerHTML = L.length ? L.map(function (i) {
      return '<tr><td><strong>' + esc(E.code(org.id === null ? '' : org.nom, i.numero)) + '</strong></td><td>' + esc(nomInscrit(i)) + '</td>' + (pay ? '<td>' + bt(i, 'paye', 'Reçu', 'À vérifier') + '</td>' : '') + '<td>' + bt(i, 'present', 'Présent', 'Pointer') + '</td>' +
        Q.map(function (f) { return '<td class="x-rep">' + esc(i.reponses[f.id] || '') + '</td>'; }).join('') + (pay ? '<td>' + esc(i.reference || '') + '</td>' : '') + '<td><button type="button" class="x-b x-b--non" data-id="' + i.id + '" data-k="sup" aria-label="Retirer ' + esc(nomInscrit(i)) + '">Retirer</button></td></tr>';
    }).join('') : '<tr><td colspan="' + (Q.length + 6) + '">' + (INS.length ? 'Personne ne correspond à cette recherche.' : 'Aucun inscrit pour le moment.') + '</td></tr>';
  }
  function ajout(x) {
    var f = $('iF'); f.hidden = !f.hidden; if (f.hidden) return;
    f.innerHTML = '<p>Pour une personne inscrite sur place ou par téléphone. Seul le nom est obligatoire.</p><div class="x-grille">' + x.formulaire.map(function (q) {
      return champ(esc(q.nom), q.type === 'liste' || q.type === 'cases' || q.type === 'ouinon' ? '<select data-q="' + q.id + '"><option value="">Choisir</option>' + (q.choix || ['Oui', 'Non']).map(function (o) { return '<option>' + esc(o) + '</option>'; }).join('') + '</select>' : '<input data-q="' + q.id + '" ' + (q.type === 'date' ? 'type="date"' : 'maxlength="300"') + '>');
    }).join('') + '</div><button type="submit" class="v-btn">Ajouter</button>';
    f.querySelector('input').focus();
    f.onsubmit = function (e) {
      e.preventDefault(); var rep = {}; f.querySelectorAll('[data-q]').forEach(function (i) { var k = i.getAttribute('data-q'), q = x.formulaire.filter(function (y) { return y.id === k; })[0]; if (i.value.trim()) rep[k] = q.type === 'cases' ? [i.value] : i.value.trim(); });
      c().rpc('inscrire_evenement', { p_evenement: x.id, p_reponses: rep }).then(function (r) { if (r.error) { dire($('iM'), r.error.message, false); return; } dire($('iM'), 'Inscrit ajouté : ' + E.code(org.id === null ? '' : org.nom, r.data), true); f.hidden = true; lire(x); });
    };
  }
  function exporter(x) {
    var Q = questions(x), cel = function (t) { t = String(t == null ? '' : t); if (/^[=@\t\r]/.test(t) || (/^[+-]/.test(t) && !/^[+-][\d ().-]+$/.test(t))) t = '\'' + t; return '"' + t.replace(/"/g, '""') + '"'; };
    var L = [['N°', 'Nom', 'Prénom'].concat(Q.map(function (f) { return f.nom; }), ['Référence du paiement', 'Paiement reçu', 'Présent', 'Inscrit le'])].concat(INS.map(function (i) {
      return [E.code(org.id === null ? '' : org.nom, i.numero), i.reponses.nom, i.reponses.prenom].concat(Q.map(function (f) { return i.reponses[f.id]; }), [i.reference, i.paye ? 'Oui' : 'Non', i.present ? 'Oui' : 'Non', new Date(i.created_at).toLocaleString('fr-FR')]);
    }));
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + L.map(function (l) { return l.map(cel).join(';'); }).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
    a.download = 'inscrits-' + x.titre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 50).replace(/-$/, '') + '.csv'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
  }

  /* ═════ Actualités ═════ */
  function listeActus() {
    pan.innerHTML = '<div class="x-tete"><h2>Actualités</h2><button class="v-btn" type="button" id="acN">Écrire une actualité</button></div><div id="acL"><p class="v-vide">Chargement…</p></div>';
    $('acN').onclick = function () { formActu(); };
    moi(c().from('actualites').select('*')).order('date_publication', { ascending: false }).order('id', { ascending: false }).then(function (r) {
      if (!$('acL')) return; if (r.error) { $('acL').innerHTML = '<p class="v-vide">Chargement impossible : ' + esc(r.error.message) + '</p>'; return; }
      AC = r.data || [];
      $('acL').innerHTML = AC.length ? AC.map(function (x) {
        return '<div class="x-ligne">' + (/^https:/.test(x.image_url || '') ? '<img src="' + esc(x.image_url) + '" alt="">' : '') + '<div class="x-ligne__txt"><strong>' + esc(x.titre) + '</strong><span>' + esc(E.dfr(x.date_publication)) + '</span><span>' + esc(etatNat(x)) + '</span></div>' + puce(x) + '<div class="x-actions"><button type="button" class="x-b" data-mod="' + x.id + '">Modifier</button><button type="button" class="x-b x-b--non" data-sup="' + x.id + '">Supprimer</button></div></div>';
      }).join('') : '<p class="v-vide">Aucune actualité. Écrivez la première.</p>';
    });
    $('acL').onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return; var i = +(b.getAttribute('data-mod') || b.getAttribute('data-sup')), x = AC.filter(function (y) { return y.id === i; })[0]; if (!x) return;
      if (b.hasAttribute('data-mod')) formActu(x); else if (confirm('Supprimer « ' + x.titre + ' » définitivement ?')) c().from('actualites').delete().eq('id', i).then(function (r) { if (r.error) alert(err(r.error)); listeActus(); });
    };
  }
  function formActu(x) {
    var nouveau = !x, image = x && x.image_url || ''; x = x || { publie: true, national: 'propose', date_publication: E.aujourdhui() };
    pan.innerHTML = '<form class="x-form" id="acF" novalidate><div class="x-tete"><h2>' + (nouveau ? 'Écrire une actualité' : 'Modifier l\'actualité') + '</h2><button type="button" class="v-btn v-btn--bord" id="acR">Retour à la liste</button></div><section><div class="x-grille">' +
      champ('Titre', inp('aT', x.titre), 'x-2') + champ('Date', inp('aD', x.date_publication, 'type="date"')) + champ('Résumé en une ou deux phrases', '<textarea id="aR" rows="2" maxlength="500">' + esc(x.resume || '') + '</textarea>', 'x-tout') + champ('Texte complet', '<textarea id="aC" rows="8" maxlength="10000">' + esc(x.contenu || '') + '</textarea>', 'x-tout') +
      '<div class="x-tout x-image"><img id="aI" alt="Photo" ' + (image ? 'src="' + esc(image) + '"' : 'hidden') + '><label class="v-btn v-btn--bord">Choisir une photo<input type="file" id="aIf" accept="image/jpeg,image/png,image/webp" class="x-cache"></label><button type="button" class="x-b" id="aIr" ' + (image ? '' : 'hidden') + '>Retirer la photo</button><span id="aIm" role="status"></span></div></div></section><section class="x-fin">' +
      (org.id === null ? '' : x.national === 'oui' ? '<p>Le national reprend déjà cette actualité sur le site principal.</p>' : x.national === 'refuse' ? '<p>Le national laisse cette actualité sur la page de l\'OL.</p>' : '<label class="e-case"><input type="checkbox" id="aN" ' + (x.national === 'propose' ? 'checked' : '') + '> <span><strong>Proposer aussi pour le site principal</strong><br>Le national choisit les actualités qu\'il reprend.</span></label>') +
      '<div class="x-actions"><button type="button" class="v-btn v-btn--bord" id="aBr">Enregistrer sans publier</button><button type="submit" class="v-btn">Publier</button></div><p id="aM" role="alert"></p></section></form>';
    $('acR').onclick = listeActus;
    $('aIf').onchange = function () { lireImage(this, dossier('actualites'), 1400, $('aIm'), function (u) { image = u; $('aI').src = u; $('aI').hidden = $('aIr').hidden = false; }); };
    $('aIr').onclick = function () { image = ''; $('aI').hidden = true; this.hidden = true; };
    function sauver(publie) {
      var row = { titre: v('aT'), date_publication: v('aD') || E.aujourdhui(), resume: v('aR') || null, contenu: v('aC') || null, image_url: image || null, publie: publie };
      if (!row.titre) return dire($('aM'), 'Le titre est obligatoire.', false);
      if ($('aN')) row.national = $('aN').checked ? 'propose' : 'non'; if (nouveau) row.ol_id = org.id;
      (nouveau ? c().from('actualites').insert(row) : c().from('actualites').update(row).eq('id', x.id)).then(function (r) { if (r.error) { dire($('aM'), err(r.error), false); return; } listeActus(); scrollTo(0, 0); });
    }
    $('acF').onsubmit = function (e) { e.preventDefault(); sauver(true); }; $('aBr').onclick = function () { sauver(false); };
  }

  /* ═════ Page de l'OL ═════ */
  function pageOl() {
    pan.innerHTML = '<p class="v-vide">Chargement…</p>'; var o = org;
    c().from('pages_ol').select('*').eq('ol_id', o.id).maybeSingle().then(function (r) {
      if (org !== o || onglet !== 'pag') return; if (r.error) { pan.innerHTML = '<p class="v-vide">Chargement impossible : ' + esc(r.error.message) + '</p>'; return; }
      var p = r.data || {}, P = (p.photos || []).slice();
      pan.innerHTML = '<form class="x-form" id="pF" novalidate><div class="x-tete"><h2>Page de l\'OL</h2><a class="v-btn v-btn--bord" href="organisation.html?ol=' + esc(o.slug) + '">Voir la page</a></div><p>Tout ce que vous écrivez ici est public. Laissez vide ce que vous ne voulez pas montrer.</p><section><div class="x-grille">' +
        champ('Présentation de l\'OL', '<textarea id="p_presentation" rows="5" maxlength="4000">' + esc(p.presentation || '') + '</textarea>', 'x-tout') + champ('Mot du Président', '<textarea id="p_mot_president" rows="2" maxlength="600">' + esc(p.mot_president || '') + '</textarea>', 'x-tout') +
        champ('Année de création', inp('p_annee_creation', p.annee_creation, 'inputmode="numeric" maxlength="4"')) + champ('Nombre de membres actifs', inp('p_membres', p.membres, 'inputmode="numeric" maxlength="6"')) + champ('Rencontres mensuelles', inp('p_rencontres', p.rencontres, 'maxlength="200" placeholder="Jour, heure et lieu"'), 'x-2') + champ('Siège', inp('p_siege', p.siege, 'maxlength="200" placeholder="Quartier, ville"'), 'x-2') +
        champ('E-mail', inp('p_email', p.email, 'type="email" maxlength="200"')) + champ('Téléphone et WhatsApp', inp('p_telephone', p.telephone, 'type="tel" maxlength="30"')) + champ('Facebook', inp('p_facebook', p.facebook, 'maxlength="300" placeholder="https://facebook.com/…"')) + champ('Instagram', inp('p_instagram', p.instagram, 'maxlength="300" placeholder="https://instagram.com/…"')) + champ('LinkedIn', inp('p_linkedin', p.linkedin, 'maxlength="300" placeholder="https://linkedin.com/…"')) +
        '</div></section><section><h3>Photos</h3><p>Douze photos au plus.</p><div class="x-photos" id="pP"></div><label class="v-btn v-btn--bord">Ajouter une photo<input type="file" id="pPf" accept="image/jpeg,image/png,image/webp" class="x-cache"></label> <span id="pPm" role="status"></span></section>' +
        '<section><h3>Comité Directeur Local</h3><p>' + (role >= 3 ? 'La composition se remplit dans l\'administration. <a href="admin.html">Ouvrir l\'administration</a>' : 'La composition est remplie par le Président dans l\'administration.') + '</p></section><section class="x-fin"><div class="x-actions"><button type="submit" class="v-btn">Enregistrer</button></div><p id="pM" role="alert"></p></section></form>';
      function photos() { $('pP').innerHTML = P.map(function (u, i) { return '<div><img src="' + esc(u) + '" alt="Photo ' + (i + 1) + '"><button type="button" class="x-b x-b--non" data-ph="' + i + '">Retirer</button></div>'; }).join(''); } photos();
      $('pP').onclick = function (e) { var b = e.target.closest('[data-ph]'); if (b) { P.splice(+b.getAttribute('data-ph'), 1); photos(); } };
      $('pPf').onchange = function () { if (P.length >= 12) { this.value = ''; dire($('pPm'), 'Douze photos au plus.', false); return; } lireImage(this, 'ol/' + o.id, 1600, $('pPm'), function (u) { P.push(u); photos(); }); };
      $('pF').onsubmit = function (e) {
        e.preventDefault(); var m = $('pM'), row = { ol_id: o.id, photos: P, maj_le: new Date().toISOString() };
        ['presentation', 'mot_president', 'rencontres', 'siege', 'email', 'telephone', 'facebook', 'instagram', 'linkedin'].forEach(function (k) { row[k] = v('p_' + k) || null; });
        ['annee_creation', 'membres'].forEach(function (k) { var t = v('p_' + k).replace(/\s/g, ''); row[k] = t === '' ? null : +t; });
        if (row.annee_creation !== null && !(row.annee_creation >= 1950 && row.annee_creation <= 2100)) return dire(m, 'Vérifiez l\'année de création.', false);
        if (row.membres !== null && !(row.membres >= 0 && row.membres % 1 === 0)) return dire(m, 'Vérifiez le nombre de membres.', false);
        if (row.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(row.email)) return dire(m, 'Vérifiez l\'adresse e-mail.', false);
        if (row.telephone && !/^[+0-9 ().-]{6,30}$/.test(row.telephone)) return dire(m, 'Le téléphone ne doit contenir que des chiffres.', false);
        var l = ['facebook', 'instagram', 'linkedin'].filter(function (k) { return row[k] && !/^https:\/\/[^\s<>"]+$/.test(row[k]); })[0]; if (l) return dire(m, 'Le lien ' + l + ' doit commencer par https://', false);
        c().from('pages_ol').upsert(row).then(function (q) { if (q.error) dire(m, err(q.error), false); else dire(m, 'Page enregistrée. Elle est visible sur le site.', true); });
      };
    });
  }

  /* ═════ Partenaires ═════ */
  var PA = [];
  function listePart() {
    pan.innerHTML = '<div class="x-tete"><h2>Partenaires</h2><button class="v-btn" type="button" id="paN">Ajouter un partenaire</button></div><p>' + (org.id === null ? 'Ils apparaissent sur l\'accueil et sur la page Partenaires.' : 'Ils apparaissent sur la page de l\'OL et sur la page Partenaires du site.') + '</p><div id="paL"><p class="v-vide">Chargement…</p></div>';
    $('paN').onclick = function () { formPart(); };
    moi(c().from('partenaires').select('*')).order('ordre').order('id').then(function (r) {
      if (!$('paL')) return; if (r.error) { $('paL').innerHTML = '<p class="v-vide">Chargement impossible : ' + esc(r.error.message) + '</p>'; return; }
      PA = r.data || [];
      $('paL').innerHTML = PA.length ? PA.map(function (x) {
        return '<div class="x-ligne">' + (/^https:/.test(x.logo_url || '') ? '<img class="x-logo" src="' + esc(x.logo_url) + '" alt="">' : '') + '<div class="x-ligne__txt"><strong>' + esc(x.nom) + '</strong><span>' + esc(x.secteur || '') + '</span></div>' + puce(x) + '<div class="x-actions"><button type="button" class="x-b" data-mod="' + x.id + '">Modifier</button><button type="button" class="x-b x-b--non" data-sup="' + x.id + '">Supprimer</button></div></div>';
      }).join('') : '<p class="v-vide">Aucun partenaire. Ajoutez le premier.</p>';
    });
    $('paL').onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return; var i = +(b.getAttribute('data-mod') || b.getAttribute('data-sup')), x = PA.filter(function (y) { return y.id === i; })[0]; if (!x) return;
      if (b.hasAttribute('data-mod')) formPart(x); else if (confirm('Supprimer « ' + x.nom + ' » de la liste des partenaires ?')) c().from('partenaires').delete().eq('id', i).then(function (r) { if (r.error) alert(err(r.error)); listePart(); });
    };
  }
  function formPart(x) {
    var nouveau = !x, image = x && x.logo_url || ''; x = x || { ordre: PA.length + 1 };
    pan.innerHTML = '<form class="x-form" id="paF" novalidate><div class="x-tete"><h2>' + (nouveau ? 'Ajouter un partenaire' : 'Modifier le partenaire') + '</h2><button type="button" class="v-btn v-btn--bord" id="paR">Retour à la liste</button></div><section><div class="x-grille">' +
      champ('Nom', inp('bN', x.nom, 'maxlength="150"'), 'x-2') + champ('Secteur <small>(facultatif)</small>', inp('bS', x.secteur, 'maxlength="150" placeholder="Banque, média, institution…"'), 'x-2') + champ('Site Internet <small>(facultatif)</small>', inp('bU', x.site_url, 'maxlength="300" placeholder="https://…"'), 'x-2') +
      champ('Partenaire depuis <small>(année)</small>', inp('bD', x.depuis, 'inputmode="numeric" maxlength="4"')) + champ('Ordre d\'affichage', inp('bO', x.ordre || 0, 'inputmode="numeric" maxlength="4"')) +
      '<div class="x-tout x-image"><img id="bI" class="x-logo" alt="Logo" ' + (image ? 'src="' + esc(image) + '"' : 'hidden') + '><label class="v-btn v-btn--bord">Choisir le logo<input type="file" id="bIf" accept="image/jpeg,image/png,image/webp" class="x-cache"></label><button type="button" class="x-b" id="bIr" ' + (image ? '' : 'hidden') + '>Retirer le logo</button><span id="bIm" role="status"></span></div></div></section>' +
      '<section class="x-fin"><div class="x-actions"><button type="button" class="v-btn v-btn--bord" id="bBr">Enregistrer sans publier</button><button type="submit" class="v-btn">Publier</button></div><p id="bM" role="alert"></p></section></form>';
    $('paR').onclick = listePart;
    $('bIf').onchange = function () { lireImage(this, dossier('partenaires'), 700, $('bIm'), function (u) { image = u; $('bI').src = u; $('bI').hidden = $('bIr').hidden = false; }); };
    $('bIr').onclick = function () { image = ''; $('bI').hidden = true; this.hidden = true; };
    function sauver(publie) {
      var row = { nom: v('bN'), secteur: v('bS') || null, site_url: v('bU') || null, depuis: v('bD') ? +v('bD') : null, ordre: +v('bO') || 0, logo_url: image || null, publie: publie }, m = $('bM');
      if (!row.nom) return dire(m, 'Le nom est obligatoire.', false);
      if (row.site_url && !/^https?:\/\/[^\s<>"]+$/.test(row.site_url)) return dire(m, 'Le site doit commencer par https://', false);
      if (row.depuis !== null && !(row.depuis >= 1950 && row.depuis <= 2100)) return dire(m, 'Vérifiez l\'année.', false);
      if (nouveau) row.ol_id = org.id;
      (nouveau ? c().from('partenaires').insert(row) : c().from('partenaires').update(row).eq('id', x.id)).then(function (r) { if (r.error) { dire(m, err(r.error), false); return; } listePart(); scrollTo(0, 0); });
    }
    $('paF').onsubmit = function (e) { e.preventDefault(); sauver(true); }; $('bBr').onclick = function () { sauver(false); };
  }

  /* ═════ Propositions des OL (national) ═════ */
  function propositions() {
    pan.innerHTML = '<div class="x-tete"><h2>Propositions des OL</h2></div><p>Choisissez ce qui apparaît aussi sur le site principal. Tout reste visible sur la page de l\'OL.</p><div id="nL"><p class="v-vide">Chargement…</p></div>';
    var S = function (t, d) { return c().from(t).select('id, titre, national, publie, ' + d + ', organisations_locales!inner(nom, slug)').eq('publie', true).neq('national', 'non').order(d, { ascending: false }).limit(200); };
    Promise.all([S('evenements', 'date_debut'), S('actualites', 'date_publication')]).then(function (r) {
      if (!$('nL')) return; if (r[0].error || r[1].error) { $('nL').innerHTML = '<p class="v-vide">Chargement impossible. Rechargez la page.</p>'; return; }
      var L = r[0].data.map(function (x) { x.t = 'evenements'; x.d = x.date_debut; return x; }).concat(r[1].data.map(function (x) { x.t = 'actualites'; x.d = x.date_publication; return x; })).filter(function (x) { return x.organisations_locales; });
      L.sort(function (a, b) { return (a.national === 'propose' ? 0 : 1) - (b.national === 'propose' ? 0 : 1) || (a.d < b.d ? 1 : -1); });
      $('nL').innerHTML = L.length ? L.map(function (x) {
        return '<div class="x-ligne"><span class="x-genre">' + (x.t === 'evenements' ? 'Événement' : 'Actualité') + '</span><div class="x-ligne__txt"><strong><a href="' + (x.t === 'evenements' ? 'evenement.html?id=' + x.id : 'organisation.html?ol=' + esc(x.organisations_locales.slug) + '#actu-' + x.id) + '">' + esc(x.titre) + '</a></strong><span>JCI ' + esc(x.organisations_locales.nom) + ', ' + esc(E.dfr(x.d)) + '</span></div>' +
          (x.national === 'propose' ? '<span class="x-puce x-puce--br">À décider</span>' : '<span class="x-puce ' + (x.national === 'oui' ? 'x-puce--ok' : '') + '">' + (x.national === 'oui' ? 'Affiché sur le site' : 'Laissé à l\'OL') + '</span>') +
          '<div class="x-actions">' + (x.national !== 'oui' ? '<button type="button" class="x-b x-b--ok" data-t="' + x.t + '" data-id="' + x.id + '" data-n="oui">Afficher sur le site</button>' : '') + (x.national !== 'refuse' ? '<button type="button" class="x-b" data-t="' + x.t + '" data-id="' + x.id + '" data-n="refuse">Laisser à l\'OL</button>' : '') + '</div></div>';
      }).join('') : '<p class="v-vide">Aucune proposition pour le moment.</p>';
    });
    $('nL').onclick = function (e) { var b = e.target.closest('[data-n]'); if (!b) return; b.disabled = true; c().from(b.getAttribute('data-t')).update({ national: b.getAttribute('data-n') }).eq('id', +b.getAttribute('data-id')).then(function (r) { if (r.error) alert(err(r.error)); propositions(); }); };
  }

  /* ═════ Navigation ═════ */
  function aller(o) {
    onglet = o; pan = $('xPan'); $('xOnglets').querySelectorAll('[data-x]').forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-x') === o ? 'true' : 'false'); });
    ({ evt: listeEvts, ins: inscrits, act: listeActus, par: listePart, pag: pageOl, nat: propositions })[o]();
  }
  function choisir(i) {
    org = ORGS[i]; $('xTabIns').hidden = !org.inscrits; $('xTabPag').hidden = org.id === null; $('xSous').textContent = org.id === null ? 'Événements et actualités de la JCI Togo.' : org.nom + '. Accès réservé au Président et au Secrétaire Général.';
    if ((onglet === 'ins' && !org.inscrits) || (onglet === 'pag' && org.id === null)) onglet = 'evt'; choixEvt = null; aller(onglet);
  }
  var fait = false;
  function ouvrir(s) {
    if (!s || fait) return; fait = true; role = s.role;
    c().rpc('mes_ol_gerees').then(function (r) {
      if (r.error) { fait = false; $('xAcces').textContent = 'L\'espace n\'a pas pu se charger. Rechargez la page.'; return; }
      ORGS = r.data || [];
      if (!ORGS.length) { $('xAcces').textContent = 'Cet espace est réservé au Président et au Secrétaire Général de chaque OL. Si vous occupez l\'un de ces postes, demandez à votre Président de vous inscrire dans le Comité Directeur Local.'; return; }
      $('xAcces').hidden = true; $('xEspace').hidden = false; $('xTabNat').hidden = role < 4;
      $('xOl').innerHTML = ORGS.map(function (o, i) { return '<option value="' + i + '">' + esc(o.nom) + '</option>'; }).join(''); $('xChoix').hidden = ORGS.length < 2;
      $('xOl').onchange = function () { choisir(+this.value); }; $('xOnglets').onclick = function (e) { var b = e.target.closest('[data-x]'); if (b) aller(b.getAttribute('data-x')); };
      choisir(0);
    });
  }
  document.addEventListener('jci:auth', function (e) { ouvrir(e.detail); });
  if (window.JCIAuth && JCIAuth.getSession()) ouvrir(JCIAuth.getSession());
})();
