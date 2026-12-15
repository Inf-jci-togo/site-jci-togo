/* ════════════════════════════════════════════════════════════════
 *  js/admin-verrou.js — Verrou de l'Administration
 *  1. À chaque ouverture de admin.html, l'utilisateur retape son mot de passe.
 *  2. Après 2 minutes sans activité, un message demande s'il est toujours là ;
 *     sans réponse dans les 10 secondes, la page d'administration se ferme.
 * ════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var INACTIVITE_MS = 2 * 60 * 1000;
  var DELAI_S = 10;
  var SORTIE = 'profil.html';

  var deverrouille = false, minuterie = null, compte = null, restant = DELAI_S, email = null;

  var css = document.createElement('style');
  css.textContent =
    'body.adm-verrouille > *:not(.adm-verrou){visibility:hidden!important}' +
    '.adm-verrou{position:fixed;inset:0;z-index:10000;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(11,31,58,.92)}' +
    '.adm-verrou[hidden]{display:none}' +
    '.adm-verrou__box{background:#fff;border-radius:14px;max-width:380px;width:100%;padding:1.6rem 1.5rem;box-shadow:0 20px 60px rgba(0,0,0,.35);font-family:var(--font-sans,"DM Sans",sans-serif);color:#0B1F3A}' +
    '.adm-verrou__titre{font-family:var(--font-serif,"Cormorant Garamond",serif);font-size:1.5rem;font-weight:700;margin:0 0 .35rem}' +
    '.adm-verrou__txt{font-size:.85rem;color:#5b6475;margin:0 0 1rem;line-height:1.5}' +
    '.adm-verrou input{width:100%;box-sizing:border-box;padding:.65rem .8rem;border:1.5px solid rgba(11,31,58,.2);border-radius:8px;font:inherit;font-size:.95rem;margin-bottom:.6rem}' +
    '.adm-verrou input:focus{outline:none;border-color:#C4922A}' +
    '.adm-verrou__actions{display:flex;gap:.5rem;flex-wrap:wrap;margin-top:.4rem}' +
    '.adm-verrou__btn{flex:1;padding:.65rem 1rem;border-radius:8px;border:0;font:inherit;font-weight:600;cursor:pointer;background:#0B1F3A;color:#fff}' +
    '.adm-verrou__btn--ghost{background:#FAF7F2;color:#0B1F3A;border:1px solid rgba(11,31,58,.15)}' +
    '.adm-verrou__err{min-height:1.2em;font-size:.8rem;color:#B91C1C;margin:.2rem 0 0}' +
    '.adm-verrou__lien{display:inline-block;margin-top:.8rem;font-size:.78rem;color:#C4922A}' +
    '.adm-verrou__compte{font-size:2.6rem;font-weight:700;color:#C4922A;text-align:center;margin:.2rem 0 .8rem;font-variant-numeric:tabular-nums}';
  document.head.appendChild(css);

  function el(html) { var d = document.createElement('div'); d.innerHTML = html; return d.firstChild; }

  var verrou = el(
    '<div class="adm-verrou" role="dialog" aria-modal="true" aria-labelledby="avTitre">' +
      '<form class="adm-verrou__box" id="avForm" novalidate>' +
        '<h2 class="adm-verrou__titre" id="avTitre">Administration</h2>' +
        '<p class="adm-verrou__txt">Pour des raisons de sécurité, confirmez votre mot de passe pour ouvrir l\'administration.<br><strong id="avEmail"></strong></p>' +
        '<input type="password" id="avMdp" autocomplete="current-password" placeholder="Mot de passe" aria-label="Mot de passe">' +
        '<p class="adm-verrou__err" id="avErr" role="alert"></p>' +
        '<div class="adm-verrou__actions">' +
          '<button class="adm-verrou__btn" type="submit" id="avOk">Ouvrir</button>' +
          '<button class="adm-verrou__btn adm-verrou__btn--ghost" type="button" id="avQuitter">Quitter</button>' +
        '</div>' +
        '<a class="adm-verrou__lien" href="login.html">Mot de passe oublié ?</a>' +
      '</form>' +
    '</div>');

  var alerte = el(
    '<div class="adm-verrou" role="alertdialog" aria-modal="true" aria-labelledby="aaTitre" hidden>' +
      '<div class="adm-verrou__box">' +
        '<h2 class="adm-verrou__titre" id="aaTitre">Êtes-vous toujours là ?</h2>' +
        '<p class="adm-verrou__txt">Aucune activité depuis 2 minutes. Sans réponse, l\'administration se fermera dans :</p>' +
        '<div class="adm-verrou__compte" id="aaCompte" aria-live="assertive">10</div>' +
        '<div class="adm-verrou__actions">' +
          '<button class="adm-verrou__btn" type="button" id="aaOui">Je suis toujours là</button>' +
          '<button class="adm-verrou__btn adm-verrou__btn--ghost" type="button" id="aaFermer">Fermer maintenant</button>' +
        '</div>' +
      '</div>' +
    '</div>');

  function $(id) { return document.getElementById(id); }
  function quitter() { deverrouille = false; window.location.replace(SORTIE); }

  /* ── Inactivité ── */
  function relancer() {
    if (!deverrouille || !alerte.hidden) return;
    clearTimeout(minuterie);
    minuterie = setTimeout(avertir, INACTIVITE_MS);
  }
  function avertir() {
    restant = DELAI_S; $('aaCompte').textContent = restant;
    alerte.hidden = false; $('aaOui').focus();
    clearInterval(compte);
    compte = setInterval(function () {
      restant -= 1; $('aaCompte').textContent = Math.max(restant, 0);
      if (restant <= 0) { clearInterval(compte); quitter(); }
    }, 1000);
  }
  function confirmer() {
    clearInterval(compte); alerte.hidden = true; relancer();
  }
  ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart', 'wheel', 'input'].forEach(function (ev) {
    document.addEventListener(ev, relancer, { passive: true, capture: true });
  });
  /* Retour sur l'onglet après plus de 2 min : on demande aussi */
  var cache = 0;
  document.addEventListener('visibilitychange', function () {
    if (!deverrouille) return;
    if (document.hidden) { cache = Date.now(); return; }
    if (cache && Date.now() - cache >= INACTIVITE_MS && alerte.hidden) { clearTimeout(minuterie); avertir(); }
  });

  /* ── Mot de passe ── */
  function ouvrir() {
    deverrouille = true;
    verrou.hidden = true;
    document.body.classList.remove('adm-verrouille');
    relancer();
  }
  function verifier(e) {
    e.preventDefault();
    var mdp = $('avMdp').value, err = $('avErr');
    if (!mdp) { err.textContent = 'Saisissez votre mot de passe.'; return; }
    var c = window.JCIAuth && JCIAuth.client();
    if (!c || !email) { err.textContent = 'Session introuvable. Reconnectez-vous.'; return; }
    $('avOk').disabled = true; err.textContent = '';
    c.auth.signInWithPassword({ email: email, password: mdp }).then(function (r) {
      $('avOk').disabled = false; $('avMdp').value = '';
      if (r.error) { err.textContent = /invalid/i.test(r.error.message || '') ? 'Mot de passe incorrect.' : 'Vérification impossible : ' + r.error.message; $('avMdp').focus(); return; }
      ouvrir();
    }, function () { $('avOk').disabled = false; err.textContent = 'Vérification impossible. Vérifiez votre connexion Internet.'; });
  }

  function demarrer() {
    document.body.appendChild(verrou);
    document.body.appendChild(alerte);
    document.body.classList.add('adm-verrouille');
    $('avForm').addEventListener('submit', verifier);
    $('avQuitter').addEventListener('click', quitter);
    $('aaOui').addEventListener('click', confirmer);
    $('aaFermer').addEventListener('click', quitter);
    document.addEventListener('jci:auth', function (ev) {
      var s = ev.detail;
      if (!s || !s.email || deverrouille) return;
      email = s.email;
      $('avEmail').textContent = s.email;
      if (document.activeElement !== $('avMdp')) $('avMdp').focus();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarrer);
  else demarrer();
})();
