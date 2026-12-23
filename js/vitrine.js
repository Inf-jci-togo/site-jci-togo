/* JCI TOGO : actualités, agenda (événements + formations) et formulaire de contact des pages publiques */
(function () {
  'use strict';
  var MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  var COURT = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  var toutes = [];
  function $$(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  /* espaces insécables de la ponctuation française */
  function fr(t) { return esc(t).replace(/ ([:!?»])/g, '\u00a0$1').replace(/« /g, '«\u00a0'); }
  function dfr(d, court) { if (!d) return ''; var p = String(d).slice(0, 10).split('-'); return (+p[2] === 1 ? '1er' : +p[2]) + ' ' + (court ? COURT : MOIS)[+p[1] - 1] + ' ' + p[0]; }
  function lienSur(u) { return /^(https?:\/\/|[a-z0-9_-]+\.html)/i.test(u || '') ? u : ''; }
  function client() { return window.JCIAuth && JCIAuth.client(); }
  function vide(el, t) { el.innerHTML = '<p class="v-vide">' + esc(t) + '</p>'; }
  function aujourdhui() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }

  /* ── Fenêtre de lecture ── */
  var modal, retour;
  function ouvrir(html) {
    if (!modal) {
      modal = document.createElement('div'); modal.className = 'v-modal'; modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-modal', 'true'); modal.setAttribute('aria-labelledby', 'vModalTitre');
      modal.innerHTML = '<div class="v-modal__boite"><button type="button" class="v-modal__fermer" aria-label="Fermer">×</button><div class="v-modal__corps"></div></div>';
      document.body.appendChild(modal);
      modal.addEventListener('click', function (e) { if (e.target === modal || e.target.closest('.v-modal__fermer')) fermer(); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !modal.hidden) fermer(); });
    }
    retour = document.activeElement; modal.querySelector('.v-modal__corps').innerHTML = html; modal.hidden = false;
    document.body.style.overflow = 'hidden'; modal.querySelector('.v-modal__fermer').focus();
  }
  function fermer() { modal.hidden = true; document.body.style.overflow = ''; if (retour && retour.focus) retour.focus(); }

  /* ── Actualités ── */
  function carte(a) {
    var img = /^https:\/\//.test(a.image_url || '') ? '<img src="' + esc(a.image_url) + '" alt="" loading="lazy">' : '';
    return '<article class="v-carte"><div class="v-carte__photo' + (img ? '' : ' v-carte__photo--vide') + '">' + img + '</div>' +
      '<p class="v-carte__date"><time datetime="' + esc(a.date_publication) + '">' + dfr(a.date_publication) + '</time>' + (a.organisations_locales ? ', <a href="organisation.html?ol=' + esc(a.organisations_locales.slug) + '">JCI ' + esc(a.organisations_locales.nom) + '</a>' : '') + '</p>' +
      '<h3><a href="#actu-' + a.id + '" data-actu="' + a.id + '">' + fr(a.titre) + '</a></h3><p>' + fr(a.resume || '') + '</p></article>';
  }
  function lire(a) {
    var l = lienSur(a.lien);
    ouvrir((/^https:\/\//.test(a.image_url || '') ? '<img class="v-modal__photo" src="' + esc(a.image_url) + '" alt="">' : '') +
      '<p class="v-carte__date">' + (a.etiquette ? esc(a.etiquette) + ', ' : '') + dfr(a.date_publication) + '</p><h2 id="vModalTitre">' + fr(a.titre) + '</h2>' +
      '<div class="v-modal__texte">' + esc(a.contenu || a.resume || '') + '</div>' + (l ? '<p><a class="v-btn" href="' + esc(l) + '">En savoir plus</a></p>' : ''));
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-actu]'); if (!t) return;
    var a = toutes.filter(function (x) { return x.id === +t.getAttribute('data-actu'); })[0];
    if (a) { e.preventDefault(); lire(a); }
  });
  function actualites(c) {
    var zones = $$('[data-actualites]'); if (!zones.length) return;
    c.from('actualites').select('id, titre, resume, contenu, etiquette, image_url, date_publication, lien, organisations_locales(nom, slug)').eq('publie', true).eq('national', 'oui')
      .order('date_publication', { ascending: false }).order('id', { ascending: false }).then(function (r) {
        zones.forEach(function (z) {
          if (r.error) { vide(z, 'Les actualités n\'ont pas pu se charger. Rechargez la page.'); return; }
          toutes = r.data || []; var n = +z.getAttribute('data-actualites');
          if (!toutes.length) { vide(z, 'Aucune actualité pour le moment.'); return; }
          z.innerHTML = (n ? toutes.slice(0, n) : toutes).map(carte).join('');
        });
        var m = /^#actu-(\d+)$/.exec(location.hash); if (m) { var a = toutes.filter(function (x) { return x.id === +m[1]; })[0]; if (a) lire(a); }
      });
  }

  /* ── Agenda ── */
  function periode(d, f) { return dfr(d, true) + (f && f !== d ? '<br><small>au ' + dfr(f, true) + '</small>' : ''); }
  function ligne(o) {
    return '<div class="v-date"><div class="v-date__jour">' + periode(o.debut, o.fin) + '</div><div class="v-date__texte"><strong>' + fr(o.titre) + '</strong>' +
      (o.lieu ? '<span>' + esc(o.lieu) + '</span>' : '') + (o.resume ? '<p>' + esc(o.resume) + '</p>' : '') + '</div>' +
      (o.lien ? '<a href="' + esc(o.lien) + '">' + esc(o.action) + '</a>' : '') + '</div>';
  }
  function evt(e) { return { debut: e.date_debut, fin: e.date_fin, titre: e.titre, lieu: [e.organisations_locales ? 'JCI ' + e.organisations_locales.nom : '', e.lieu].filter(Boolean).join(', '), lien: 'evenement.html?id=' + e.id, action: JCIEvt.etat(e, 0).ouvert ? 'Voir et s\'inscrire' : 'Voir' }; }
  function evenements(c) {
    var ag = $$('[data-agenda]')[0], av = $$('[data-evenements="avenir"]')[0], j = aujourdhui();
    if (!ag && !av) return;
    var q = c.from('evenements').select(JCIEvt.COLS + ', organisations_locales(nom, slug, region)').eq('publie', true).eq('national', 'oui').order('date_debut');
    if (av) {
      Promise.all([q, c.from('organisations_locales').select('id, nom, region').eq('actif', true).eq('est_inf', false).order('id')]).then(function (r) {
        if (r[0].error) { vide(av, 'Les événements n\'ont pas pu se charger. Rechargez la page.'); return; }
        var E = r[0].data || [], so = document.getElementById('fOrg'), sr = document.getElementById('fReg'), sp = document.getElementById('fPer');
        so.innerHTML = '<option value="">Tous</option><option value="0">JCI Togo</option>' + (r[1].data || []).map(function (o) { return '<option value="' + o.id + '">JCI ' + esc(o.nom) + '</option>'; }).join('');
        JCIEvt.places(c, E).then(function (P) {
          function afficher() {
            var L = E.filter(function (e) {
              if (so.value === '0' ? e.ol_id : so.value && String(e.ol_id) !== so.value) return false;
              if (sr.value && (!e.organisations_locales || e.organisations_locales.region !== sr.value)) return false;
              if (sp.value === 'passes') return JCIEvt.fini(e);
              return !JCIEvt.fini(e) && (sp.value !== 'mois' || e.date_debut.slice(0, 7) <= j.slice(0, 7));
            });
            if (sp.value === 'passes') L.reverse();
            if (!L.length) { vide(av, E.length ? 'Aucun événement ne correspond à ces choix.' : 'Aucun événement annoncé pour le moment.'); return; }
            av.innerHTML = L.map(function (e) { return JCIEvt.ligne(e, { ol: e.organisations_locales, montrerOl: true, pris: P[e.id] }); }).join('');
          }
          [so, sr, sp].forEach(function (s) { s.addEventListener('change', afficher); }); afficher();
        });
      });
      return;
    }
    Promise.all([
      q.gte('date_debut', j).limit(12),
      c.from('formations').select('id, titre, type, ol_id, date_prevue, lieu, en_ligne').gte('date_prevue', j).in('statut', ['programmee', 'positionnement', 'validee_inf', 'confirmee']).order('date_prevue').limit(8),
      c.from('organisations_locales').select('id, nom')
    ]).then(function (r) {
      if (r[0].error && r[1].error) { vide(ag, 'Le programme n\'a pas pu se charger. Rechargez la page.'); return; }
      var OL = {}; (r[2].data || []).forEach(function (o) { OL[o.id] = o.nom; });
      var connecte = JCIAuth.getSession && JCIAuth.getSession();
      var L = (r[0].data || []).map(evt).concat((r[1].data || []).map(function (f) {
        return { debut: f.date_prevue, titre: f.titre, lieu: [OL[f.ol_id], f.en_ligne ? 'en ligne' : f.lieu].filter(Boolean).join(', '), lien: 'formations.html', action: connecte ? 'S\'inscrire' : 'Voir et s\'inscrire' };
      })).sort(function (a, b) { return a.debut < b.debut ? -1 : 1; }).slice(0, +ag.getAttribute('data-agenda'));
      if (L.length) ag.innerHTML = L.map(ligne).join(''); else vide(ag, 'Le programme 2027 sera bientôt annoncé ici.');
    });
  }

  /* ── Contact ── */
  function contact() {
    var f = document.getElementById('contactForm'); if (!f) return;
    var note = document.getElementById('contactNote'), b = f.querySelector('button');
    function dire(t, ok) { note.style.color = ok ? '#15803D' : '#B91C1C'; note.textContent = t; }
    f.addEventListener('submit', function (e) {
      e.preventDefault(); var v = function (n) { return f.elements[n].value.trim(); };
      if (!v('nom') || !v('message') || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v('email'))) { dire('Merci d\'indiquer votre nom, une adresse e-mail valide et votre message.'); return; }
      var c = client(); if (!c) { dire('Envoi impossible pour le moment. Écrivez à difjcitogo@gmail.com.'); return; }
      b.disabled = true;
      c.from('messages_contact').insert({ type: 'general', nom: v('nom'), email: v('email'), telephone: v('telephone') || null, message: v('message') }).then(function (r) {
        b.disabled = false;
        if (r.error) { dire('Le message n\'est pas parti. Réessayez ou écrivez à difjcitogo@gmail.com.'); return; }
        f.reset(); dire('Message envoyé. Merci, nous vous répondrons par e-mail.', true);
      });
    });
  }
  function demarrer() {
    contact(); var c = client();
    if (!c) { $$('[data-actualites],[data-agenda],[data-evenements="avenir"]').forEach(function (z) { vide(z, 'Contenu indisponible : vérifiez votre connexion Internet puis rechargez la page.'); }); return; }
    actualites(c); evenements(c);
  }
  window.JCIVitrine = { carte: carte, vide: vide, ajouter: function (L) { toutes = toutes.concat(L); }, lireHash: function () { var m = /^#actu-(\d+)$/.exec(location.hash); if (m) { var a = toutes.filter(function (x) { return x.id === +m[1]; })[0]; if (a) lire(a); } } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarrer); else demarrer();
})();
