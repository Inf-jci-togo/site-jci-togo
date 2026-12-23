/* JCI TOGO : page d'un événement et inscription ouverte à tous (evenement.html?id=12) */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); }, E = JCIEvt, esc = E.esc, ID = +(new URLSearchParams(location.search).get('id'));
  var https = function (u) { return /^https:\/\//.test(u || '') ? u : ''; };
  function perdu(t) { $('eDetails').innerHTML = '<p class="v-vide">' + esc(t) + ' <a href="evenements.html">Voir tous les événements</a></p>'; }
  /* Un champ du formulaire composé par l'organisateur */
  function champ(f) {
    var n = 'r_' + f.id, lib = '<span>' + esc(f.nom) + (f.oblig ? '' : ' <small>(facultatif)</small>') + '</span>', at = ' name="' + n + '"' + (f.oblig ? ' required' : '');
    if (f.type === 'cases') return '<fieldset data-cases="' + esc(f.id) + '"><legend>' + lib + '</legend>' + f.choix.map(function (x) { return '<label class="e-case"><input type="checkbox" value="' + esc(x) + '"> ' + esc(x) + '</label>'; }).join('') + '</fieldset>';
    if (f.type === 'liste' || f.type === 'ouinon') return '<label>' + lib + '<select' + at + '><option value="">Choisir</option>' + (f.type === 'ouinon' ? ['Oui', 'Non'] : f.choix).map(function (x) { return '<option>' + esc(x) + '</option>'; }).join('') + '</select></label>';
    if (f.type === 'long') return '<label>' + lib + '<textarea rows="3" maxlength="2000"' + at + '></textarea></label>';
    var auto = { nom: 'family-name', prenom: 'given-name' }[f.id] || { tel: 'tel', mail: 'email' }[f.type] || 'off';
    return '<label>' + lib + '<input type="' + ({ tel: 'tel', mail: 'email', date: 'date' }[f.type] || 'text') + '"' + (f.type === 'nombre' ? ' inputmode="decimal"' : '') + ' maxlength="300" autocomplete="' + auto + '"' + at + '></label>';
  }
  function demarrer() {
    var c = window.JCIAuth && JCIAuth.client();
    if (!c) { perdu('Page indisponible : vérifiez votre connexion Internet.'); return; }
    if (!ID) { perdu('Cet événement n\'existe pas.'); return; }
    c.from('evenements').select(E.COLS + ', description, image_url, consignes, formulaire, organisations_locales(nom, slug, region)').eq('id', ID).maybeSingle().then(function (r) {
      if (r.error) { perdu('L\'événement n\'a pas pu se charger. Rechargez la page.'); return; }
      if (!r.data) { perdu('Cet événement n\'existe pas ou n\'est plus affiché.'); return; }
      var e = r.data; E.places(c, [e]).then(function (P) { afficher(c, e, P[e.id] || 0); });
    });
  }
  function afficher(c, e, pris) {
    var ol = e.organisations_locales, orga = ol ? 'JCI ' + ol.nom : 'JCI Togo', s = E.etat(e, pris);
    document.title = e.titre + ' — JCI Togo'; $('eTitre').textContent = e.titre;
    $('eOrg').innerHTML = 'Organisé par ' + (ol ? '<a href="organisation.html?ol=' + esc(ol.slug) + '">' + esc(orga) + '</a>' : '<strong>JCI Togo</strong>');
    var maj = function (t) { return t.charAt(0).toUpperCase() + t.slice(1); }, li = function (a, b) { return b ? '<div><dt>' + a + '</dt><dd>' + b + '</dd></div>' : ''; };
    var lien = /^(https?:\/\/|[a-z0-9_-]+\.html)/i.test(e.lien || '') ? e.lien : '';
    $('eDetails').innerHTML = (https(e.image_url) ? '<img class="e-affiche" src="' + esc(e.image_url) + '" alt="Affiche : ' + esc(e.titre) + '">' : '') +
      (e.description || e.resume ? '<p class="e-desc">' + esc(e.description || e.resume) + '</p>' : '') + '<dl class="o-infos">' +
      li('Date', esc(maj(E.dlong(e.date_debut)) + (e.date_fin && e.date_fin !== e.date_debut ? ' au ' + E.dlong(e.date_fin) : '') + (e.heure ? ', ' + E.heure(e.heure) : ''))) +
      li('Lieu', esc(e.lieu || '')) + li('Tarif', e.inscription || e.tarif ? esc(e.tarif ? E.argent(e.tarif) : 'Gratuit') : '') +
      li('Places', e.inscription && e.places ? esc(Math.max(0, e.places - pris) + ' encore libres sur ' + e.places) : '') + li('Inscription', e.inscription && e.date_limite ? 'Jusqu\'au ' + esc(E.dfr(e.date_limite)) : '') + '</dl>' +
      (lien ? '<p><a class="v-btn v-btn--bord" href="' + esc(lien) + '" target="_blank" rel="noopener noreferrer">En savoir plus</a></p>' : '');
    var z = $('eForm');
    if (!e.inscription) return;
    z.hidden = false;
    if (!s.ouvert) { z.innerHTML = '<h2>Inscriptions <em>closes</em></h2><p>' + (s.texte === 'Complet' ? 'Toutes les places sont prises.' : 'Il n\'est plus possible de s\'inscrire en ligne.') + '</p>'; return; }
    function formulaire() {
      z.innerHTML = '<form class="v-form" novalidate><div><h2>S\'<em>inscrire</em></h2><p>Ouvert à tous, sans compte.</p></div>' + e.formulaire.map(champ).join('') +
        (e.tarif ? '<div class="e-paie"><strong>Paiement : ' + esc(E.argent(e.tarif)) + '</strong>' + (e.consignes ? '<span>' + esc(e.consignes) + '</span>' : '') + '</div><label><span>Référence du paiement <small>(facultatif)</small></span><input name="reference" maxlength="100" autocomplete="off"></label>' : '') +
        '<label class="e-case"><input type="checkbox" name="accord"> <span>J\'accepte que ' + esc(orga) + ' utilise ces informations pour organiser cet événement.</span></label>' +
        '<button type="submit" class="v-btn">Envoyer mon inscription</button><p class="e-msg" role="alert"></p></form>';
      var f = z.querySelector('form'), msg = z.querySelector('.e-msg'), b = f.querySelector('button');
      f.addEventListener('submit', function (ev) {
        ev.preventDefault(); msg.textContent = '';
        var rep = {}, manque = null;
        e.formulaire.forEach(function (q) {
          var v, el;
          if (q.type === 'cases') { el = f.querySelector('[data-cases="' + q.id + '"]'); v = Array.prototype.map.call(el.querySelectorAll('input:checked'), function (x) { return x.value; }); if (v.length) rep[q.id] = v; }
          else { el = f.elements['r_' + q.id]; v = el.value.trim(); if (v) rep[q.id] = v; }
          var faux = v.length && ((q.type === 'mail' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) || (q.type === 'tel' && !/^[+0-9 ().-]{8,25}$/.test(v)));
          if (!manque && (faux || (q.oblig && !v.length))) manque = { el: el, t: faux ? 'Vérifiez « ' + q.nom + ' ».' : 'Remplissez « ' + q.nom + ' ».' };
        });
        if (manque) { msg.textContent = manque.t; (manque.el.matches('fieldset') ? manque.el.querySelector('input') : manque.el).focus(); return; }
        if (!f.elements.accord.checked) { msg.textContent = 'Cochez la case d\'accord pour envoyer votre inscription.'; f.elements.accord.focus(); return; }
        b.disabled = true; b.textContent = 'Envoi…';
        c.rpc('inscrire_evenement', { p_evenement: e.id, p_reponses: rep, p_reference: f.elements.reference ? f.elements.reference.value.trim() : null }).then(function (r) {
          b.disabled = false; b.textContent = 'Envoyer mon inscription';
          if (r.error) { msg.textContent = r.error.code === 'P0001' ? r.error.message + (/[.!?]$/.test(r.error.message) ? '' : '.') : 'L\'inscription n\'est pas partie. Vérifiez votre connexion et réessayez.'; return; }
          z.innerHTML = '<div class="e-recu" tabindex="-1"><h2>Inscription <em>reçue</em></h2><p>Présentez ce numéro à l\'entrée. Faites une capture d\'écran pour le garder.</p><div class="e-numero">' + esc(E.code(ol && ol.nom, r.data)) + '</div><p>' + esc(e.titre) + ', ' + esc(E.dlong(e.date_debut)) + '</p>' +
            (e.tarif ? '<p>Votre place est confirmée dès que l\'organisateur a vérifié le paiement.</p>' : '') + '<button type="button" class="v-btn v-btn--bord">Inscrire une autre personne</button></div>';
          z.querySelector('button').addEventListener('click', formulaire); z.firstChild.focus(); z.scrollIntoView({ block: 'center' });
        }, function () { b.disabled = false; b.textContent = 'Envoyer mon inscription'; msg.textContent = 'L\'inscription n\'est pas partie. Vérifiez votre connexion et réessayez.'; });
      });
    }
    formulaire();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarrer); else demarrer();
})();
