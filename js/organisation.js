/* JCI TOGO : page publique d'une Organisation Locale (organisation.html?ol=slug) */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); }, E = JCIEvt, esc = E.esc;
  var slug = new URLSearchParams(location.search).get('ol') || '';
  function vide(id, t) { $(id).innerHTML = '<p class="v-vide">' + esc(t) + '</p>'; }
  function perdu(t) {
    $('oNom').textContent = 'Organisation Locale'; $('oSous').innerHTML = esc(t) + ' <a href="ol.html" style="color:#7FD0F2">Voir les 13 Organisations Locales</a>';
    var m = document.querySelector('main'); while (m.children.length > 1) m.removeChild(m.lastElementChild);
  }
  function chiffre(n, l) { return '<div><strong>' + esc(n) + '</strong><span>' + esc(l) + '</span></div>'; }
  function info(t, h) { return '<div><dt>' + t + '</dt><dd>' + h + '</dd></div>'; }
  var https = function (u) { return /^https:\/\//.test(u || '') ? u : ''; };

  function demarrer() {
    var c = window.JCIAuth && JCIAuth.client();
    if (!c) { perdu('Page indisponible : vérifiez votre connexion Internet.'); return; }
    if (!/^[a-z0-9-]+$/.test(slug)) { perdu('Cette page n\'existe pas.'); return; }
    c.from('organisations_locales').select('id, nom, slug, region, localisation, president_nom, pages_ol(*)').eq('slug', slug).eq('actif', true).eq('est_inf', false).maybeSingle().then(function (r) {
      if (r.error) { perdu('La page n\'a pas pu se charger. Rechargez-la.'); return; }
      if (!r.data) { perdu('Cette page n\'existe pas.'); return; }
      afficher(c, r.data);
    });
  }
  function afficher(c, o) {
    var R = E.REGIONS[o.region] || E.REGIONS.national, p = (Array.isArray(o.pages_ol) ? o.pages_ol[0] : o.pages_ol) || {}, mots = o.nom.split(' ');
    document.title = 'JCI ' + o.nom + ' — JCI Togo';
    $('oFil').textContent = 'JCI ' + o.nom;
    $('oNom').innerHTML = 'JCI ' + (mots.length > 1 ? esc(mots[0]) + ' <em>' + esc(mots.slice(1).join(' ')) + '</em>' : '<em>' + esc(o.nom) + '</em>');
    $('oSigle').textContent = E.sigle(o.nom); $('oSigle').style.background = R.c; $('oSigle').style.color = R.sur;
    $('oSous').innerHTML = esc(o.localisation || R.nom) + (o.president_nom ? '. Président(e) 2027 : <strong>' + esc(o.president_nom) + '</strong>' : '');
    $('oRejoindre').href = $('oRejoindre2').href = 'ol.html?rejoindre=' + o.id + '#joinForm';

    /* Présentation et contacts */
    var tel = (p.telephone || '').replace(/[^\d+]/g, ''), reseaux = [['Facebook', p.facebook], ['Instagram', p.instagram], ['LinkedIn', p.linkedin]].filter(function (x) { return https(x[1]); });
    var I = (p.rencontres ? info('Rencontres mensuelles', esc(p.rencontres)) : '') + (p.siege ? info('Siège', esc(p.siege)) : '') +
      (p.email ? info('E-mail', '<a href="mailto:' + esc(p.email) + '">' + esc(p.email) + '</a>') : '') + (tel ? info('Téléphone et WhatsApp', '<a href="tel:' + esc(tel) + '">' + esc(p.telephone) + '</a>') : '') +
      (reseaux.length ? info('Réseaux', reseaux.map(function (x) { return '<a href="' + esc(x[1]) + '" target="_blank" rel="noopener noreferrer">' + x[0] + '</a>'; }).join(', ')) : '');
    if (p.presentation || p.mot_president || I) {
      $('presentation').hidden = $('traitPres').hidden = $('mPres').hidden = false;
      $('oPres').textContent = p.presentation || ''; $('oPres').hidden = !p.presentation;
      if (p.mot_president) { $('oMot').hidden = false; $('oMot').textContent = p.mot_president; }
      $('contact-ol').innerHTML = I; $('contact-ol').hidden = !I;
    }
    if (p.email || tel) $('oContact').hidden = false;
    var ph = (p.photos || []).filter(https);
    if (ph.length) { $('photos').hidden = $('mPhotos').hidden = false; $('oPhotos').innerHTML = ph.map(function (u, i) { return '<a href="' + esc(u) + '" target="_blank" rel="noopener"><img src="' + esc(u) + '" alt="JCI ' + esc(o.nom) + ', photo ' + (i + 1) + '" loading="lazy"></a>'; }).join(''); }

    function chiffres(st) {
      var s = ((st && st.par_ol) || []).filter(function (x) { return x.slug === o.slug; })[0];
      var L = (s ? [chiffre(s.formateurs, 'formateurs INF'), chiffre(s.formations_annee, 'formations en ' + st.annee)] : [])
        .concat(p.membres ? [chiffre(p.membres, 'membres actifs')] : [], p.annee_creation ? [chiffre(p.annee_creation, 'année de création')] : []);
      $('oChiffres').innerHTML = L.join(''); $('oChiffres').hidden = !L.length; $('oChiffres').style.setProperty('--n', L.length);
    }
    c.rpc('statistiques_publiques').then(function (r) { chiffres(r.data); });

    /* Actualités */
    c.from('actualites').select('id, titre, resume, contenu, etiquette, image_url, date_publication, lien').eq('ol_id', o.id).eq('publie', true)
      .order('date_publication', { ascending: false }).order('id', { ascending: false }).then(function (r) {
        if (r.error) { vide('oActus', 'Les actualités n\'ont pas pu se charger.'); return; }
        var L = r.data || []; if (!L.length) { vide('oActus', 'Aucune actualité pour le moment.'); return; }
        JCIVitrine.ajouter(L);
        $('oActus').innerHTML = L.slice(0, 3).map(JCIVitrine.carte).join('');
        if (L.length > 3) { $('oPlus').hidden = false; $('oPlus').onclick = function () { $('oActus').innerHTML = L.map(JCIVitrine.carte).join(''); this.hidden = true; }; }
        JCIVitrine.lireHash();
      });

    /* Événements de l'OL et formations programmées */
    var j = E.aujourdhui();
    Promise.all([
      c.from('evenements').select(E.COLS).eq('ol_id', o.id).eq('publie', true).order('date_debut'),
      c.from('formations').select('id, titre, date_prevue, heure_prevue, lieu, en_ligne').eq('ol_id', o.id).gte('date_prevue', j).in('statut', ['programmee', 'positionnement', 'validee_inf', 'confirmee']).order('date_prevue').limit(12)
    ]).then(function (r) {
      if (r[0].error && r[1].error) { vide('oAgenda', 'Les événements n\'ont pas pu se charger.'); return; }
      var T = r[0].data || [], av = T.filter(function (e) { return !E.fini(e); }), old = T.filter(E.fini).reverse();
      E.places(c, av).then(function (P) {
        var L = av.map(function (e) { return { d: e.date_debut, h: E.ligne(e, { pris: P[e.id] }) }; }).concat((r[1].data || []).map(function (f) {
          return { d: f.date_prevue, h: E.ligne({ titre: f.titre, date_debut: f.date_prevue, heure: f.heure_prevue, lieu: f.en_ligne ? 'en ligne' : f.lieu }, { lien: 'formations.html', action: 'Voir la formation', texte: 'Formation INF' }) };
        })).sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; });
        if (L.length) $('oAgenda').innerHTML = L.map(function (x) { return x.h; }).join(''); else vide('oAgenda', 'Aucun événement annoncé pour le moment.');
      });
      if (old.length) { $('oPassesBloc').hidden = false; $('oPasses').innerHTML = old.map(function (e) { return E.ligne(e, { action: 'Voir' }); }).join(''); }
    });

    JCIPartenaires.pourOl(c, o.id, $('partenaires'), $('oPart')).then(function (n) { if (n) $('mPart').hidden = false; if (n && location.hash === '#partenaires') $('partenaires').scrollIntoView(); });

    /* Comité Directeur Local */
    JCIOrganes.injecterCss();
    c.rpc('composition_organe', { p_organe: 'ol', p_ol: o.id }).then(function (r) {
      if (r.error) { vide('oCdl', 'La composition n\'a pas pu se charger.'); return; }
      $('oCdl').innerHTML = JCIOrganes.rendrePublic('ol', r.data || []);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarrer); else demarrer();
})();
