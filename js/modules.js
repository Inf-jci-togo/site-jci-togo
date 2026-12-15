/* ════════════════════════════════════════════════════════════════
 *  js/modules.js — Modules de formation
 *  Formateur : propose un module (documents déposés dans le stockage « modules »),
 *              puis l'envoie à la commission.
 *  Commission : étudie, vote ; le président de la commission (ou le DINF) décide.
 * ════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var BUCKET = 'modules', MAX = 25 * 1024 * 1024;
  var PIECES = [
    { cat: 'powerpoint', lib: 'PowerPoint de la formation', aide: 'Support projeté (.pptx, .ppt, .pdf)', requis: true },
    { cat: 'manuel_participant', lib: 'Manuel du participant', aide: 'Remis aux participants', requis: true },
    { cat: 'guide_formateur', lib: 'Guide du formateur', aide: 'Déroulé, consignes, timing', requis: true },
    { cat: 'fiche_evaluation', lib: 'Fiche d\'évaluation', aide: 'Évaluation de la formation', requis: true },
    { cat: 'test', lib: 'Test', aide: 'Test des acquis qui accompagne le module', requis: true },
    { cat: 'accessoire', lib: 'Documents accessoires', aide: 'Facultatif, plusieurs fichiers possibles', requis: false, multiple: true }
  ];
  var LIB_CAT = {}; PIECES.forEach(function (p) { LIB_CAT[p.cat] = p.lib; });
  var PUBLICS = { POTENTIEL: 'Potentiels', MEMBRE: 'Membres', PUBLIC: 'Formation publique', INF: 'Formateurs (INF)' };
  var STATUTS = {
    brouillon: ['Brouillon', 'gris'], soumis: ['Envoyé à la commission', 'bleu'], en_examen: ['En examen', 'bleu'],
    corrections: ['Corrections demandées', 'jaune'], certifie: ['Certifié', 'vert'], rejete: ['Rejeté', 'rouge']
  };
  var MIMES = { pdf: 'application/pdf', ppt: 'application/vnd.ms-powerpoint', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xls: 'application/vnd.ms-excel',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', odp: 'application/vnd.oasis.opendocument.presentation',
    odt: 'application/vnd.oasis.opendocument.text', ods: 'application/vnd.oasis.opendocument.spreadsheet', jpg: 'image/jpeg', jpeg: 'image/jpeg',
    png: 'image/png', zip: 'application/zip', txt: 'text/plain' };

  var S = null, MES = [], COURANT = null, PIECES_M = [], PRESIDE = false, COMM = [];

  function $(id) { return document.getElementById(id); }
  function c() { return JCIAuth.client(); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (x) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[x]; }); }
  function dfr(d) { return d ? new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : ''; }
  function pill(st) { var x = STATUTS[st] || [st, 'gris']; return '<span class="mod-pill mod-pill--' + x[1] + '">' + esc(x[0]) + '</span>'; }
  function taille(o) { return o > 1048576 ? (o / 1048576).toFixed(1).replace('.', ',') + ' Mo' : Math.max(1, Math.round(o / 1024)) + ' Ko'; }
  function nomSur(n) {
    var ext = (n.match(/\.([a-z0-9]{1,5})$/i) || ['', ''])[1].toLowerCase();
    var base = n.replace(/\.[^.]+$/, '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'fichier';
    return { nom: base + (ext ? '.' + ext : ''), ext: ext };
  }
  function ouvrirFichier(chemin, nom) {
    c().storage.from(BUCKET).createSignedUrl(chemin, 600, { download: nom }).then(function (r) {
      if (r.error) { alert('Fichier inaccessible : ' + r.error.message); return; }
      window.open(r.data.signedUrl, '_blank', 'noopener');
    });
  }

  /* ═══ Accès ═══ */
  function acces(s) {
    S = s;
    var a = $('modAcces');
    if (!s) {
      a.hidden = false;
      a.innerHTML = '<p class="mod-vide">Cet espace est réservé aux formateurs et à la commission de certification. <a href="login.html" onclick="try{sessionStorage.setItem(\'jciTogo_returnTo\',\'modules.html\')}catch(e){}">Connectez-vous</a>.</p>';
      $('modTabs').hidden = true; $('panMes').hidden = true; $('panComm').hidden = true; return;
    }
    c().rpc('je_preside_commission').then(function (r) {
      PRESIDE = !!r.data;
      var formateur = !!s.nif, comm = s.commission || PRESIDE;
      if (!formateur && !comm) {
        a.hidden = false;
        a.innerHTML = '<p class="mod-vide">Cet espace est réservé aux formateurs de l\'INF et à la commission de certification.</p>';
        return;
      }
      a.hidden = true; $('modTabs').hidden = false;
      $('tabMes').hidden = !formateur; $('tabComm').hidden = !comm;
      onglet(location.hash === '#commission' && comm ? 'comm' : formateur ? 'mes' : 'comm');
      if (formateur) chargerMes();
      if (comm) chargerComm();
    });
  }
  function onglet(t) {
    document.querySelectorAll('.mod-tab').forEach(function (b) { b.classList.toggle('is-active', b.getAttribute('data-tab') === t); b.setAttribute('aria-selected', b.getAttribute('data-tab') === t); });
    $('panMes').hidden = t !== 'mes'; $('panComm').hidden = t !== 'comm';
  }
  document.querySelectorAll('.mod-tab').forEach(function (b) { b.addEventListener('click', function () { onglet(b.getAttribute('data-tab')); }); });

  /* ═══ Mes modules ═══ */
  function chargerMes() {
    c().from('modules_formation').select('*').eq('formateur_nif', S.nif).order('created_at', { ascending: false }).then(function (r) {
      MES = r.data || [];
      $('mesListe').innerHTML = MES.length ? MES.map(function (m) {
        var modif = m.statut === 'brouillon' || m.statut === 'corrections';
        return '<div class="mod-item"><div class="mod-item__top"><div><div class="mod-item__titre">' + esc(m.titre) + (m.numero ? ' · ' + esc(m.numero) : '') + '</div>' +
          '<div class="mod-item__meta">' + esc(PUBLICS[m.public_cible] || '') + (m.duree_heures ? ' · ' + String(m.duree_heures).replace('.', ',') + ' h' : '') +
          (m.soumis_le ? ' · envoyé le ' + dfr(m.soumis_le) : ' · créé le ' + dfr(m.created_at)) + (m.decision_le ? ' · décision le ' + dfr(m.decision_le) : '') + '</div></div>' + pill(m.statut) + '</div>' +
          (m.commentaire_commission ? '<p class="mod-item__txt"><strong>Commission :</strong> ' + esc(m.commentaire_commission) + '</p>' : '') +
          '<div class="mod-item__btns">' +
            '<button class="mod-btn mod-btn--sm' + (modif ? '' : ' mod-btn--ghost') + '" type="button" data-ouvrir="' + m.id + '">' + (modif ? (m.statut === 'corrections' ? 'Corriger et renvoyer' : 'Compléter') : 'Voir') + '</button>' +
            (m.statut === 'brouillon' ? '<button class="mod-btn mod-btn--sm mod-btn--danger" type="button" data-supprimer="' + m.id + '">Supprimer</button>' : '') +
          '</div></div>';
      }).join('') : '<p class="mod-vide">Vous n\'avez encore proposé aucun module. Cliquez sur « Proposer un module ».</p>';
    });
  }

  function ouvrir(m) {
    COURANT = m || null; PIECES_M = [];
    var modif = !m || m.statut === 'brouillon' || m.statut === 'corrections';
    $('editeur').hidden = false;
    $('edTitre').textContent = m ? m.titre : 'Nouveau module';
    $('fTitre').value = m ? m.titre : ''; $('fPublic').value = m ? m.public_cible : 'MEMBRE';
    $('fDuree').value = m && m.duree_heures ? m.duree_heures : ''; $('fObjectifs').value = m ? m.objectifs || '' : ''; $('fDescription').value = m ? m.description || '' : '';
    $('edForm').querySelectorAll('input,select,textarea,button').forEach(function (x) { x.disabled = !modif; });
    $('edMsg').textContent = m ? '' : 'Enregistrez d\'abord le module, puis déposez les documents.';
    $('btnEnregistrer').textContent = m ? 'Enregistrer les modifications' : 'Enregistrer et passer aux documents';
    var ret = $('edRetour');
    ret.hidden = !(m && m.commentaire_commission);
    ret.innerHTML = m && m.commentaire_commission ? '<strong>' + (m.statut === 'corrections' ? 'Corrections demandées par la commission' : 'Avis de la commission') + ' :</strong><br>' + esc(m.commentaire_commission) : '';
    $('piecesZone').hidden = !m; $('envMsg').textContent = '';
    $('btnEnvoyer').hidden = !modif;
    $('btnEnvoyer').textContent = m && m.statut === 'corrections' ? 'Renvoyer à la commission' : 'Envoyer à la commission';
    if (m) chargerPieces();
    $('editeur').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function chargerPieces() {
    c().from('module_pieces').select('*').eq('module_id', COURANT.id).order('created_at').then(function (r) {
      PIECES_M = r.data || []; afficherPieces();
    });
  }
  function afficherPieces() {
    var modif = COURANT.statut === 'brouillon' || COURANT.statut === 'corrections';
    $('pieces').innerHTML = PIECES.map(function (p) {
      var fs = PIECES_M.filter(function (x) { return x.categorie === p.cat; });
      return '<div class="mod-piece"><div class="mod-piece__nom">' + esc(p.lib) + (p.requis ? ' *' : '') + '<small>' + esc(p.aide) + '</small></div>' +
        '<div class="mod-fichiers">' + (fs.length ? fs.map(function (f) {
          return '<div class="mod-fichier">📄 <a href="#" data-dl="' + esc(f.chemin) + '" data-nom="' + esc(f.nom_fichier) + '">' + esc(f.nom_fichier) + '</a>' +
            (f.taille ? ' <small style="color:var(--text-soft)">' + taille(f.taille) + '</small>' : '') +
            (modif ? ' <button type="button" data-retirer="' + f.id + '" title="Retirer ce fichier" aria-label="Retirer ' + esc(f.nom_fichier) + '">✕</button>' : '') + '</div>';
        }).join('') : (p.requis ? '<span class="mod-manque">Document manquant</span>' : '<span class="mod-vide" style="font-size:.8rem">Aucun</span>')) + '</div>' +
        (modif ? '<label class="mod-btn mod-btn--sm mod-btn--ghost mod-upload">' + (fs.length && !p.multiple ? 'Remplacer' : 'Déposer') +
          '<input type="file" data-cat="' + p.cat + '"' + (p.multiple ? ' multiple' : '') + ' accept=".pdf,.ppt,.pptx,.doc,.docx,.xls,.xlsx,.odp,.odt,.ods,.jpg,.jpeg,.png,.zip,.txt"></label>' : '<span></span>') +
        '</div>';
    }).join('');
    var manque = PIECES.filter(function (p) { return p.requis && !PIECES_M.some(function (x) { return x.categorie === p.cat; }); });
    $('checklist').innerHTML = manque.length ? '<strong>À compléter avant l\'envoi :</strong> ' + manque.map(function (p) { return esc(p.lib); }).join(', ') + '.'
      : '<strong style="color:#166534">✓ Dossier complet.</strong> Vous pouvez l\'envoyer à la commission.';
    $('btnEnvoyer').disabled = !!manque.length;
  }

  function deposer(cat, files) {
    var p = PIECES.filter(function (x) { return x.cat === cat; })[0];
    var liste = Array.prototype.slice.call(files);
    var trop = liste.filter(function (f) { return f.size > MAX; });
    if (trop.length) { alert('Fichier trop volumineux (25 Mo maximum) : ' + trop.map(function (f) { return f.name; }).join(', ')); return; }
    var anciens = p.multiple ? [] : PIECES_M.filter(function (x) { return x.categorie === cat; });
    $('envMsg').textContent = 'Envoi de ' + liste.length + ' fichier(s)…';
    var chaine = Promise.resolve(), erreurs = [];
    liste.forEach(function (f, i) {
      chaine = chaine.then(function () {
        var n = nomSur(f.name);
        var type = f.type || MIMES[n.ext] || 'application/octet-stream';
        var chemin = S.nif + '/' + COURANT.id + '/' + cat + '-' + Date.now() + '-' + i + '-' + n.nom;
        return c().storage.from(BUCKET).upload(chemin, f, { contentType: type, upsert: false }).then(function (r) {
          if (r.error) { erreurs.push(f.name + ' : ' + (/mime|type/i.test(r.error.message) ? 'format non accepté' : r.error.message)); return; }
          return c().from('module_pieces').insert({ module_id: COURANT.id, categorie: cat, chemin: chemin, nom_fichier: f.name.slice(0, 255), taille: f.size }).then(function (ri) {
            if (ri.error) { erreurs.push(f.name + ' : ' + ri.error.message); c().storage.from(BUCKET).remove([chemin]); }
          });
        });
      });
    });
    chaine.then(function () {
      if (!erreurs.length && anciens.length) return Promise.all(anciens.map(retirerPiece));
    }).then(function () {
      $('envMsg').textContent = erreurs.length ? '' : '✓ Document(s) déposé(s).';
      if (erreurs.length) alert('Certains fichiers n\'ont pas pu être déposés :\n' + erreurs.join('\n'));
      chargerPieces();
    });
  }
  function retirerPiece(f) {
    return c().from('module_pieces').delete().eq('id', f.id).then(function (r) {
      if (r.error) throw r.error;
      return c().storage.from(BUCKET).remove([f.chemin]);
    });
  }

  $('btnNouveau').addEventListener('click', function () { ouvrir(null); $('fTitre').focus(); });
  $('edFermer').addEventListener('click', function () { $('editeur').hidden = true; COURANT = null; });
  $('edForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var row = { titre: $('fTitre').value.trim(), public_cible: $('fPublic').value, duree_heures: $('fDuree').value ? +$('fDuree').value : null,
      objectifs: $('fObjectifs').value.trim() || null, description: $('fDescription').value.trim() || null };
    if (row.titre.length < 3) { $('edMsg').textContent = 'Indiquez le titre du module.'; $('fTitre').focus(); return; }
    $('btnEnregistrer').disabled = true; $('edMsg').textContent = 'Enregistrement…';
    var q = COURANT ? c().from('modules_formation').update(row).eq('id', COURANT.id).select().single()
                    : c().from('modules_formation').insert(Object.assign({ formateur_nif: S.nif }, row)).select().single();
    q.then(function (r) {
      $('btnEnregistrer').disabled = false;
      if (r.error) { $('edMsg').textContent = 'Erreur : ' + r.error.message; return; }
      var nouveau = !COURANT;
      chargerMes(); ouvrir(r.data);
      $('edMsg').textContent = nouveau ? '✓ Module enregistré. Déposez maintenant les documents ci-dessous.' : '✓ Modifications enregistrées.';
      if (nouveau) $('piecesZone').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
  $('btnEnvoyer').addEventListener('click', function () {
    if (!COURANT) return;
    if (!confirm('Envoyer « ' + COURANT.titre + ' » à la commission ?\nVous ne pourrez plus le modifier, sauf si la commission demande des corrections.')) return;
    var b = this; b.disabled = true; $('envMsg').textContent = 'Envoi…';
    c().rpc('soumettre_module', { p_id: COURANT.id }).then(function (r) {
      if (r.error) { b.disabled = false; $('envMsg').textContent = r.error.message; return; }
      $('editeur').hidden = true; COURANT = null; chargerMes();
      alert('Module envoyé à la commission. Vous serez informé de sa décision dans cet espace.');
    });
  });

  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.matches && t.matches('input[type=file][data-cat]') && t.files.length) { deposer(t.getAttribute('data-cat'), t.files); t.value = ''; }
  });
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-ouvrir],[data-supprimer],[data-retirer],[data-dl],[data-vote],[data-decision]') : null;
    if (!t) return;
    if (t.hasAttribute('data-dl')) { e.preventDefault(); ouvrirFichier(t.getAttribute('data-dl'), t.getAttribute('data-nom')); return; }
    if (t.hasAttribute('data-ouvrir')) { ouvrir(MES.filter(function (m) { return m.id === +t.getAttribute('data-ouvrir'); })[0]); return; }
    if (t.hasAttribute('data-supprimer')) {
      var m = MES.filter(function (x) { return x.id === +t.getAttribute('data-supprimer'); })[0];
      if (!m || !confirm('Supprimer le brouillon « ' + m.titre + ' » et ses documents ?')) return;
      c().from('module_pieces').select('chemin').eq('module_id', m.id).then(function (r) {
        var ch = (r.data || []).map(function (x) { return x.chemin; });
        return (ch.length ? c().storage.from(BUCKET).remove(ch) : Promise.resolve()).then(function () {
          return c().from('modules_formation').delete().eq('id', m.id);
        });
      }).then(function (r) {
        if (r && r.error) alert('Suppression impossible : ' + r.error.message);
        if (COURANT && COURANT.id === m.id) { $('editeur').hidden = true; COURANT = null; }
        chargerMes();
      });
      return;
    }
    if (t.hasAttribute('data-retirer')) {
      var f = PIECES_M.filter(function (x) { return x.id === +t.getAttribute('data-retirer'); })[0];
      if (!f || !confirm('Retirer « ' + f.nom_fichier + ' » ?')) return;
      retirerPiece(f).then(chargerPieces, function (er) { alert('Impossible : ' + (er.message || er)); });
      return;
    }
    if (t.hasAttribute('data-vote')) { voter(+t.getAttribute('data-id'), t.getAttribute('data-vote')); return; }
    if (t.hasAttribute('data-decision')) { decider(+t.getAttribute('data-id'), t.getAttribute('data-decision')); }
  });

  /* ═══ Commission ═══ */
  function chargerComm() {
    c().rpc('modules_commission').then(function (r) {
      if (r.error) { $('commListe').innerHTML = '<p class="mod-vide">' + esc(r.error.message) + '</p>'; return; }
      COMM = r.data || [];
      var att = COMM.filter(function (m) { return m.statut === 'soumis' || m.statut === 'en_examen'; });
      $('commCount').hidden = !att.length; $('commCount').textContent = att.length;
      var ids = COMM.map(function (m) { return m.id; });
      (ids.length ? c().from('module_pieces').select('module_id, categorie, chemin, nom_fichier').in('module_id', ids) : Promise.resolve({ data: [] })).then(function (rp) {
        var parM = {}; (rp.data || []).forEach(function (p) { (parM[p.module_id] = parM[p.module_id] || []).push(p); });
        COMM.forEach(function (m) { m.pieces = parM[m.id] || []; });
        afficherComm();
      });
    });
  }
  function afficherComm() {
    var f = $('commFiltre').value;
    var l = COMM.filter(function (m) {
      return f === 'tous' || (f === 'certifie' ? m.statut === 'certifie' : (m.statut === 'soumis' || m.statut === 'en_examen'));
    });
    $('commListe').innerHTML = l.length ? l.map(function (m) {
      var ouvert = m.statut === 'soumis' || m.statut === 'en_examen';
      var peutVoter = ouvert && S.commission && m.formateur_nif !== S.nif;
      var docs = PIECES.map(function (p) {
        return m.pieces.filter(function (x) { return x.categorie === p.cat; }).map(function (x) {
          return '<button type="button" class="mod-doc" data-dl="' + esc(x.chemin) + '" data-nom="' + esc(x.nom_fichier) + '">⬇ ' + esc(p.lib) + (p.multiple ? ' — ' + esc(x.nom_fichier) : '') + '</button>';
        }).join('');
      }).join('');
      var votes = (m.votes || []).map(function (v) {
        var lib = { favorable: '✓ Favorable', reserve: '~ Avec réserves', defavorable: '✕ Défavorable' }[v.vote] || v.vote;
        return '<div><strong>' + esc(v.membre) + '</strong> : ' + lib + (v.commentaire ? ' — <em>' + esc(v.commentaire) + '</em>' : '') + '</div>';
      }).join('');
      return '<div class="mod-item"><div class="mod-item__top"><div><div class="mod-item__titre">' + esc(m.titre) + (m.numero ? ' · ' + esc(m.numero) : '') + '</div>' +
        '<div class="mod-item__meta">Par ' + esc(m.auteur) + ' (NIF ' + esc(m.formateur_nif) + (m.ol ? ', JCI ' + esc(m.ol) : '') + ') · ' + esc(PUBLICS[m.public_cible] || '') +
          (m.duree_heures ? ' · ' + String(m.duree_heures).replace('.', ',') + ' h' : '') + (m.soumis_le ? ' · envoyé le ' + dfr(m.soumis_le) : '') + '</div></div>' + pill(m.statut) + '</div>' +
        (m.objectifs ? '<p class="mod-item__txt"><strong>Objectifs :</strong> ' + esc(m.objectifs) + '</p>' : '') +
        (m.description ? '<p class="mod-item__txt"><strong>Présentation :</strong> ' + esc(m.description) + '</p>' : '') +
        '<div class="mod-docs">' + (docs || '<span class="mod-vide" style="font-size:.8rem">Aucun document</span>') + '</div>' +
        '<div class="mod-votes"><strong>Votes :</strong> ' + m.nb_favorable + ' favorable(s) · ' + m.nb_reserve + ' avec réserves · ' + m.nb_defavorable + ' défavorable(s)' + (votes ? '<div style="margin-top:.3rem">' + votes + '</div>' : '') + '</div>' +
        (m.commentaire_commission && !ouvert ? '<p class="mod-item__txt"><strong>Décision :</strong> ' + esc(m.commentaire_commission) + '</p>' : '') +
        (peutVoter || (ouvert && PRESIDE) ? '<textarea class="mod-comment" id="com-' + m.id + '" rows="2" maxlength="2000" placeholder="Commentaire, réserves ou corrections attendues"></textarea>' : '') +
        (peutVoter ? '<div class="mod-item__btns"><span style="font-size:.8rem;font-weight:600">' + (m.mon_vote ? 'Votre vote (modifiable) :' : 'Votre vote :') + '</span>' +
          '<button type="button" class="mod-btn mod-btn--sm' + (m.mon_vote === 'favorable' ? '' : ' mod-btn--ghost') + '" data-vote="favorable" data-id="' + m.id + '">✓ Favorable</button>' +
          '<button type="button" class="mod-btn mod-btn--sm' + (m.mon_vote === 'reserve' ? '' : ' mod-btn--ghost') + '" data-vote="reserve" data-id="' + m.id + '">~ Avec réserves</button>' +
          '<button type="button" class="mod-btn mod-btn--sm' + (m.mon_vote === 'defavorable' ? '' : ' mod-btn--ghost') + '" data-vote="defavorable" data-id="' + m.id + '">✕ Défavorable</button></div>' : '') +
        (ouvert && PRESIDE ? '<div class="mod-item__btns"><span style="font-size:.8rem;font-weight:600">Décision :</span>' +
          '<button type="button" class="mod-btn mod-btn--sm mod-btn--gold" data-decision="certifie" data-id="' + m.id + '">Certifier le module</button>' +
          '<button type="button" class="mod-btn mod-btn--sm mod-btn--ghost" data-decision="corrections" data-id="' + m.id + '">Demander des corrections</button>' +
          '<button type="button" class="mod-btn mod-btn--sm mod-btn--danger" data-decision="rejete" data-id="' + m.id + '">Rejeter</button></div>' : '') +
        '</div>';
    }).join('') : '<p class="mod-vide">' + (f === 'attente' ? 'Aucun module en attente.' : 'Aucun module.') + '</p>';
  }
  $('commFiltre').addEventListener('change', afficherComm);

  function voter(id, vote) {
    var com = ($('com-' + id) || {}).value || null;
    c().rpc('voter_module', { p_id: id, p_vote: vote, p_commentaire: com }).then(function (r) {
      if (r.error) { alert('Vote impossible : ' + r.error.message); return; }
      chargerComm();
    });
  }
  function decider(id, d) {
    var m = COMM.filter(function (x) { return x.id === id; })[0]; if (!m) return;
    var com = (($('com-' + id) || {}).value || '').trim();
    if (d !== 'certifie' && !com) { alert(d === 'corrections' ? 'Indiquez dans le commentaire les corrections attendues.' : 'Indiquez dans le commentaire le motif du rejet.'); var z = $('com-' + id); if (z) z.focus(); return; }
    var q = { certifie: 'Certifier le module « ' + m.titre + ' » ? Il recevra un numéro de module certifié.', corrections: 'Renvoyer « ' + m.titre + ' » à son auteur pour corrections ?', rejete: 'Rejeter définitivement « ' + m.titre + ' » ?' }[d];
    if (!confirm(q)) return;
    c().rpc('decider_module', { p_id: id, p_decision: d, p_commentaire: com || null }).then(function (r) {
      if (r.error) { alert('Décision impossible : ' + r.error.message); return; }
      if (d === 'certifie') alert('Module certifié sous le numéro ' + r.data + '.');
      chargerComm();
    });
  }

  var cle = null;
  document.addEventListener('jci:auth', function (e) {
    var s = e.detail, k = s ? s.userId + ':' + s.role + ':' + s.nif + ':' + s.commission : 'visiteur';
    if (k === cle) return; cle = k; acces(s);
  });
})();
