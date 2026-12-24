/**
 * ════════════════════════════════════════════════════════════════════
 *  JCI TOGO — Institut National de Formation (INF)
 *  FICHIER : js/auth.js — Authentification et gestion des accès
 *  Dépendances : js/supabase-config.js + @supabase/supabase-js@2 (CDN),
 *                chargés AVANT ce fichier. Sans eux : mode hors ligne.
 * ════════════════════════════════════════════════════════════════════
 *
 *  ÉTAPE 1 — Constantes & structure
 *    · Niveaux d'accès (6 rôles)
 *    · Grades de formateurs (5 niveaux)
 *    · Permissions par rôle
 *    · Configuration, client Supabase, cache du profil
 *
 * ════════════════════════════════════════════════════════════════════
 */

(function (global) {
  'use strict';

  /* ══════════════════════════════════════════════════════════════
     1-A  NIVEAUX D'ACCÈS (rôles)
  ══════════════════════════════════════════════════════════════ */

  /**
   * Hiérarchie des rôles — du plus bas (0) au plus élevé (5).
   * Un rôle supérieur hérite de toutes les permissions des rôles inférieurs.
   */
  var ROLES = Object.freeze({
    VISITEUR    : 0,  // Non connecté — lecture publique uniquement
    MEMBRE      : 1,  // Membre JCI Togo — accès catalogue formations
    FORMATEUR   : 2,  // Formateur INF certifié — espace personnel + inscription
    COORDINATEUR: 3,  // Coordinateur OL — gestion locale (sessions, membres OL)
    ADMIN_CONTENU: 4, // Administrateur contenu (Niveau 2) — édition textes/ressources
    ADMIN_NATIONAL: 5 // Directeur National INF (Niveau 1) — accès total
  });

  /* ══════════════════════════════════════════════════════════════
     1-B  GRADES DE FORMATEURS
  ══════════════════════════════════════════════════════════════ */

  /**
   * Grades INF — heures validées requises pour chaque niveau.
   * key   : identifiant interne
   * label : libellé affiché
   * hours : heures minimales requises
   * color : couleur CSS associée (cf. base.css)
   */
  var GRADES = Object.freeze({
    ALPHA     : { key: 'alpha',    label: 'Formateur Alpha (Fα)',                 hours: 0,  color: '#1D4ED8' },
    LOCAL     : { key: 'local',    label: 'Formateur Local Alpha (FLα)',          hours: 25, color: '#0097D7' },
    NATIONAL  : { key: 'national', label: 'Formateur National Alpha (FNα)',       hours: 30, color: '#7C3AED' },
    FIJ       : { key: 'fij',      label: 'Formateur International Junior (FIJ)', hours: 30, color: '#EA580C' },
    FIS       : { key: 'fis',      label: 'Formateur International Sénior (FIS)', hours: 40, color: '#C2410C' }
  });

  /* ══════════════════════════════════════════════════════════════
     1-C  MATRICE DES PERMISSIONS
     Chaque permission est un string. Un rôle possède toutes les
     permissions listées pour lui ET pour les rôles inférieurs.
  ══════════════════════════════════════════════════════════════ */

  var PERMISSIONS = Object.freeze({

    /* VISITEUR (0) — accès public */
    [ROLES.VISITEUR]: [
      'view:home',
      'view:about',
      'view:partners',
      'view:ol',
      'view:formations:catalogue'
    ],

    /* MEMBRE (1) */
    [ROLES.MEMBRE]: [
      'formations:enroll',
      'view:certifications:info'
    ],

    /* FORMATEUR (2) */
    [ROLES.FORMATEUR]: [
      'view:profile',
      'profile:edit',
      'view:ressources',
      'ressources:download',
      'certifications:submit',
      'sessions:view'
    ],

    /* COORDINATEUR (3) */
    [ROLES.COORDINATEUR]: [
      'sessions:create',
      'sessions:manage',
      'members:ol:view',
      'members:ol:validate',
      'view:admin'
    ],

    /* ADMIN_CONTENU (4) */
    [ROLES.ADMIN_CONTENU]: [
      'view:admin',
      'admin:content:edit',
      'admin:ressources:create',
      'admin:ressources:delete',
      'admin:formations:create',
      'admin:formations:edit'
    ],

    /* ADMIN_NATIONAL (5) */
    [ROLES.ADMIN_NATIONAL]: [
      'admin:users:view',
      'admin:users:create',
      'admin:users:suspend',
      'admin:users:delete',
      'admin:certifications:approve',
      'admin:certifications:refuse',
      'admin:reports:view',
      'admin:reports:export',
      'admin:logs:view',
      'admin:formations:delete',
      'admin:formations:publish'
    ]
  });

  /* ══════════════════════════════════════════════════════════════
     1-D  CONFIGURATION GÉNÉRALE
     Authentification réelle : Supabase Auth (js/supabase-config.js).
     La session affichée est un résumé du profil, mis en cache dans
     localStorage et rafraîchi depuis la base à chaque page.
  ══════════════════════════════════════════════════════════════ */

  var CONFIG = Object.freeze({
    SESSION_KEY    : 'jciTogo_session',   // cache du profil (localStorage)
    SB_STORAGE_KEY : 'jciTogo_sb_auth',   // jetons Supabase (localStorage)
    LOGIN_PAGE     : 'login.html',
    HOME_PAGE      : 'index.html',
    ADMIN_PAGE     : 'admin.html',
    PROFILE_PAGE   : 'profil.html',

    /* Pages nécessitant une authentification minimale */
    PROTECTED_PAGES: {
      'profil.html'       : ROLES.VISITEUR,
      'espace-ol.html'    : ROLES.VISITEUR,
      'ressources.html'   : ROLES.MEMBRE,
      'certification.html': ROLES.FORMATEUR,
      'commission.html'   : ROLES.FORMATEUR,
      'inf.html'          : ROLES.FORMATEUR,
      'modules.html'      : ROLES.FORMATEUR,
      'admin.html'        : ROLES.COORDINATEUR
    }
  });

  /* ── Client Supabase (null si la bibliothèque n'a pas pu se charger) ── */
  var _sb = null;
  function sb() {
    if (_sb) return _sb;
    var cfg = global.JCI_SUPABASE;
    if (!cfg || !global.supabase || typeof global.supabase.createClient !== 'function') return null;
    _sb = global.supabase.createClient(cfg.url, cfg.key, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true,
              storageKey: CONFIG.SB_STORAGE_KEY }
    });
    return _sb;
  }

  function escapeHtml(t) {
    return String(t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }

  /* ── Cache local du profil ─────────────────────────────────────── */
  function readCache() {
    try { var raw = localStorage.getItem(CONFIG.SESSION_KEY); return raw ? JSON.parse(raw) : null; }
    catch (e) { return global.JCIAuth ? global.JCIAuth._memSession || null : null; }
  }
  function writeCache(s) {
    try {
      if (s) localStorage.setItem(CONFIG.SESSION_KEY, JSON.stringify(s));
      else localStorage.removeItem(CONFIG.SESSION_KEY);
    } catch (e) { global.JCIAuth._memSession = s; }
    try { sessionStorage.removeItem(CONFIG.SESSION_KEY); } catch (e2) { /* ancien format */ }
  }

  /* « AGONGLOVI Kokou Jean-Pierre » → nom = AGONGLOVI, prénom = Kokou Jean-Pierre */
  function splitName(full) {
    var parts = String(full || '').trim().split(/\s+/).filter(Boolean);
    var nom = [], prenom = [];
    parts.forEach(function (w) {
      var letters = w.replace(/[^A-Za-zÀ-ÿ]/g, '');
      if (prenom.length === 0 && letters && letters === letters.toUpperCase()) nom.push(w);
      else prenom.push(w);
    });
    if (!nom.length && prenom.length > 1) nom.push(prenom.pop());
    return { nom: nom.join(' '), prenom: prenom.join(' ') };
  }
  function initials(prenom, nom) {
    var a = (prenom || '').charAt(0), b = (nom || '').charAt(0);
    return ((a + b) || '?').toUpperCase();
  }

  function frError(err) {
    var m = (err && (err.message || err.error_description || err)) + '';
    if (/invalid login credentials/i.test(m)) return 'Adresse e-mail ou mot de passe incorrect.';
    if (/email not confirmed/i.test(m)) return 'Adresse e-mail non confirmée : cliquez sur le lien reçu par e-mail, ou sur « Pas reçu l\'e-mail de confirmation ? » pour en recevoir un nouveau.';
    if (/already registered|already been registered|user already exists/i.test(m)) return 'Un compte existe déjà avec cette adresse. Connectez-vous ou réinitialisez le mot de passe.';
    if (/password should be at least|weak password/i.test(m)) return 'Mot de passe trop faible : au moins 8 caractères, avec lettres et chiffres.';
    if (/error sending|sending (confirmation|recovery|magic)/i.test(m)) return 'L\'e-mail n\'a pas pu être envoyé pour le moment. Réessayez un peu plus tard ; si le problème continue, écrivez à difjcitogo@gmail.com.';
    if (/rate limit|too many/i.test(m)) return 'Trop de tentatives. Réessayez dans quelques minutes.';
    if (/failed to fetch|network/i.test(m)) return 'Connexion au serveur impossible. Vérifiez votre accès Internet.';
    if (/invalid email|unable to validate email/i.test(m)) return 'Adresse e-mail invalide.';
    return m || 'Une erreur est survenue.';
  }

  /* Construit le résumé de session à partir de la base */
  function buildSession(user) {
    var client = sb();
    return client.from('profils')
      .select('nom_complet, niveau, fonction, ol_id, formateur_nif, suspendu, membre_commission, genre, profession, photo_url, droit_cotisation')
      .eq('user_id', user.id).maybeSingle()
      .then(function (r) {
        if (r.error) throw r.error;
        var p = r.data || { nom_complet: '', niveau: 0, fonction: 'visiteur', ol_id: null, formateur_nif: null, suspendu: false };
        var jobs = [
          p.ol_id ? client.from('organisations_locales').select('nom').eq('id', p.ol_id).maybeSingle() : Promise.resolve({ data: null }),
          p.formateur_nif ? client.from('formateurs').select('nom_complet, grade, grade_depuis').eq('nif', p.formateur_nif).maybeSingle() : Promise.resolve({ data: null }),
          p.formateur_nif ? client.from('rapports').select('heures_retenues, date_formation').eq('formateur_nif', p.formateur_nif).eq('visa', 'vise') : Promise.resolve({ data: [] })
        ];
        return Promise.all(jobs).then(function (res) {
          var ol = res[0].data, f = res[1].data, rap = res[2].data || [];
          var depuis = f && f.grade_depuis ? f.grade_depuis : null;
          var heures = rap.reduce(function (t, x) {
            if (depuis && x.date_formation && x.date_formation < depuis) return t;
            return t + (Number(x.heures_retenues) || 0);
          }, 0);
          var full = p.nom_complet || (f && f.nom_complet) || (user.user_metadata && user.user_metadata.nom_complet) || user.email;
          var n = splitName(full);
          return {
            userId   : user.id,
            prenom   : n.prenom,
            nom      : n.nom,
            email    : user.email,
            role     : p.niveau,
            fonction : p.fonction,
            nif      : p.formateur_nif,
            commission: !!p.membre_commission,
            grade    : f ? f.grade : null,
            heures   : Math.round(heures * 10) / 10,
            ol       : ol ? ol.nom : '',
            olId     : p.ol_id,
            avatar   : initials(n.prenom, n.nom),
            genre    : p.genre || null,
            profession: p.profession || '',
            photoUrl : p.photo_url || null,
            droitCotisation: !!p.droit_cotisation,
            suspendu : !!p.suspendu,
            loginAt  : Date.now()
          };
        });
      });
  }

  /* ══════════════════════════════════════════════════════════════
     EXPORT : window.JCIAuth
  ══════════════════════════════════════════════════════════════ */

  global.JCIAuth = {
    ROLES      : ROLES,
    GRADES     : GRADES,
    CONFIG     : CONFIG,
    _permissions: PERMISSIONS,
    _memSession: null,

    /** Client Supabase partagé (ou null). */
    client: function () { return sb(); },
    /** Messages d'erreur en français. */
    errorMessage: frError,

    /* ════════════════════════════════════════════════════════════
       ÉTAPE 2 — GESTION DE SESSION (Supabase Auth)
    ════════════════════════════════════════════════════════════ */

    /**
     * Connexion e-mail + mot de passe.
     * @returns {Promise<{ ok: boolean, error?: string, user?: object }>}
     */
    login: function (email, password) {
      email = (email || '').trim().toLowerCase();
      if (!email || !password) return Promise.resolve({ ok: false, error: 'Veuillez remplir tous les champs.' });
      var client = sb();
      if (!client) return Promise.resolve({ ok: false, error: 'Service de connexion indisponible. Vérifiez votre accès Internet puis rechargez la page.' });
      return client.auth.signInWithPassword({ email: email, password: password })
        .then(function (r) {
          if (r.error) return { ok: false, error: frError(r.error) };
          return client.rpc('lier_mon_compte').then(function () { return null; }, function () { return null; })
            .then(function () { return buildSession(r.data.user); })
            .then(function (s) {
              if (s.suspendu) {
                return client.auth.signOut().then(function () {
                  writeCache(null);
                  return { ok: false, error: 'Ce compte est suspendu. Contactez la Direction de l\'INF.' };
                });
              }
              writeCache(s);
              return { ok: true, user: s };
            });
        })
        .catch(function (e) { return { ok: false, error: frError(e) }; });
    },

    /**
     * Inscription libre. meta : { nom_complet, nif?, ol_id? }
     * @returns {Promise<{ ok, error?, needsConfirmation? }>}
     */
    signUp: function (email, password, meta) {
      var client = sb();
      if (!client) return Promise.resolve({ ok: false, error: 'Service indisponible. Vérifiez votre accès Internet.' });
      var redirect = /^https?:/.test(location.protocol) ? location.href.split('#')[0].split('?')[0] : undefined;
      return client.auth.signUp({
        email: (email || '').trim().toLowerCase(), password: password,
        options: { data: meta || {}, emailRedirectTo: redirect }
      }).then(function (r) {
        if (r.error) return { ok: false, error: frError(r.error) };
        /* Supabase renvoie un utilisateur sans identités si l'adresse existe déjà */
        if (r.data.user && r.data.user.identities && r.data.user.identities.length === 0) {
          return { ok: false, error: frError('already registered') };
        }
        if (r.data.session) {
          return buildSession(r.data.user).then(function (s) { writeCache(s); return { ok: true, user: s }; });
        }
        return { ok: true, needsConfirmation: true };
      }).catch(function (e) { return { ok: false, error: frError(e) }; });
    },

    /** Renvoie l'e-mail de confirmation d'inscription. */
    resendConfirmation: function (email) {
      var client = sb();
      if (!client) return Promise.resolve({ ok: false, error: 'Service indisponible.' });
      var redirect = /^https?:/.test(location.protocol) ? location.href.split('#')[0].split('?')[0] : undefined;
      return client.auth.resend({ type: 'signup', email: (email || '').trim().toLowerCase(), options: { emailRedirectTo: redirect } })
        .then(function (r) { return r.error ? { ok: false, error: frError(r.error) } : { ok: true }; })
        .catch(function (e) { return { ok: false, error: frError(e) }; });
    },

    /** Envoie le lien de réinitialisation du mot de passe. */
    resetPassword: function (email) {
      var client = sb();
      if (!client) return Promise.resolve({ ok: false, error: 'Service indisponible.' });
      var redirect = /^https?:/.test(location.protocol) ? location.href.split('#')[0].split('?')[0] + '?reinit=1' : undefined;
      return client.auth.resetPasswordForEmail((email || '').trim().toLowerCase(), { redirectTo: redirect })
        .then(function (r) { return r.error ? { ok: false, error: frError(r.error) } : { ok: true }; })
        .catch(function (e) { return { ok: false, error: frError(e) }; });
    },

    /** Définit un nouveau mot de passe (après le lien de réinitialisation). */
    updatePassword: function (password) {
      var client = sb();
      if (!client) return Promise.resolve({ ok: false, error: 'Service indisponible.' });
      return client.auth.updateUser({ password: password })
        .then(function (r) { return r.error ? { ok: false, error: frError(r.error) } : { ok: true }; })
        .catch(function (e) { return { ok: false, error: frError(e) }; });
    },

    /** Déclare (ou corrige) son NIF de formateur après l'inscription. */
    requestLink: function (nif) {
      var client = sb();
      if (!client) return Promise.resolve({ ok: false, error: 'Service indisponible.' });
      return client.rpc('demander_liaison', { p_nif: nif })
        .then(function (r) { return r.error ? { ok: false, error: frError(r.error) } : { ok: true, statut: r.data }; });
    },

    /** Recharge le profil depuis la base et met à jour l'affichage. */
    refresh: function () {
      var client = sb();
      if (!client) return Promise.resolve(readCache());
      return client.auth.getSession().then(function (r) {
        var u = r.data && r.data.session && r.data.session.user;
        if (!u) { writeCache(null); return null; }
        return buildSession(u).then(function (s) {
          if (s.suspendu) { return client.auth.signOut().then(function () { writeCache(null); return null; }); }
          writeCache(s); return s;
        });
      }).catch(function () { return readCache(); });
    },

    /**
     * Déconnecte l'utilisateur courant.
     * @param {boolean} [redirect=true] — redirige vers login.html si true
     */
    logout: function (redirect) {
      writeCache(null);
      global.JCIAuth._memSession = null;
      var client = sb();
      var done = function () { if (redirect !== false) window.location.href = CONFIG.LOGIN_PAGE; };
      if (client) return client.auth.signOut().then(done, done);
      done();
      return Promise.resolve();
    },

    /**
     * Session active (résumé du profil en cache), ou null.
     * Synchrone : utilisable partout dans les pages.
     */
    getSession: function () {
      return readCache();
    },

    isLoggedIn: function () {
      return global.JCIAuth.getSession() !== null;
    },

    getCurrentRole: function () {
      var s = global.JCIAuth.getSession();
      return s ? s.role : ROLES.VISITEUR;
    },

    /** Met à jour un champ du cache local (affichage uniquement). */
    updateSession: function (key, value) {
      var session = global.JCIAuth.getSession();
      if (!session) return;
      session[key] = value;
      writeCache(session);
    },

    /* ════════════════════════════════════════════════════════════
       ÉTAPE 3 — CONTRÔLE D'ACCÈS
    ════════════════════════════════════════════════════════════ */

    /**
     * Vérifie si l'utilisateur connecté possède une permission donnée.
     * L'héritage est cumulatif : un rôle N possède toutes les permissions
     * des rôles 0 à N.
     *
     * @param {string} permission  — ex : 'admin:certifications:approve'
     * @returns {boolean}
     */
    hasPermission: function (permission) {
      var role = global.JCIAuth.getCurrentRole();
      /* Parcourir du rôle 0 jusqu'au rôle courant (héritage cumulatif) */
      for (var lvl = 0; lvl <= role; lvl++) {
        var perms = PERMISSIONS[lvl];
        if (perms && perms.indexOf(permission) !== -1) {
          return true;
        }
      }
      return false;
    },

    /**
     * Vérifie si l'utilisateur a au moins un certain niveau de rôle.
     * @param {number} minRole — constante ROLES.*
     * @returns {boolean}
     */
    hasRole: function (minRole) {
      return global.JCIAuth.getCurrentRole() >= minRole;
    },

    /**
     * Protège une page : redirige vers login.html si le rôle est insuffisant.
     * À appeler en haut du script de chaque page protégée.
     *
     * @param {number} [minRole] — si omis, vérifie juste que l'utilisateur est connecté
     * @param {string} [redirectTo] — URL de redirection (défaut : login.html)
     */
    requireAuth: function (minRole, redirectTo) {
      var session = global.JCIAuth.getSession();
      var target  = redirectTo || CONFIG.LOGIN_PAGE;

      /* Non connecté */
      if (!session) {
        /* Sauvegarder la page courante pour y revenir après login */
        try {
          sessionStorage.setItem('jciTogo_returnTo', window.location.href);
        } catch (e) { /* ignore */ }
        window.location.replace(target);
        return false;
      }

      /* Rôle insuffisant : retour vers l'espace personnel */
      if (minRole !== undefined && session.role < minRole) {
        var here = window.location.pathname.split('/').pop();
        window.location.replace(here === CONFIG.PROFILE_PAGE ? CONFIG.HOME_PAGE : CONFIG.PROFILE_PAGE);
        return false;
      }

      return true;
    },

    /**
     * Redirige automatiquement si la page courante est protégée.
     * Lit CONFIG.PROTECTED_PAGES pour trouver le niveau requis.
     * À appeler une seule fois au chargement (cf. étape 6 — init).
     */
    guardCurrentPage: function () {
      var page = (window.location.pathname.split('/').pop() || 'index.html');
      var minRole = CONFIG.PROTECTED_PAGES[page];
      if (minRole !== undefined) {
        global.JCIAuth.requireAuth(minRole);
      }
    },

    /**
     * Retourne les permissions effectives de l'utilisateur courant
     * (toutes les permissions héritées de son rôle et des rôles inférieurs).
     * @returns {string[]}
     */
    getEffectivePermissions: function () {
      var role  = global.JCIAuth.getCurrentRole();
      var perms = [];
      for (var lvl = 0; lvl <= role; lvl++) {
        if (PERMISSIONS[lvl]) {
          perms = perms.concat(PERMISSIONS[lvl]);
        }
      }
      return perms;
    },

    /**
     * Utilitaire : retourne le libellé du rôle passé en paramètre.
     * @param {number} role
     * @returns {string}
     */
    getRoleLabel: function (role) {
      var labels = {
        0: 'Visiteur',
        1: 'Membre JCI',
        2: 'Formateur INF',
        3: 'Coordinateur OL',
        4: 'Administrateur contenu',
        5: 'Directeur National INF'
      };
      return labels[role] !== undefined ? labels[role] : 'Inconnu';
    },

    /**
     * Utilitaire : retourne l'objet GRADE à partir d'une clé.
     * @param {string} gradeKey  — ex : 'alpha'
     * @returns {object|null}
     */
    getGradeInfo: function (gradeKey) {
      var keys = Object.keys(GRADES);
      for (var i = 0; i < keys.length; i++) {
        if (GRADES[keys[i]].key === gradeKey) {
          return GRADES[keys[i]];
        }
      }
      return null;
    },

    /**
     * Retourne le grade suivant (pour l'affichage "prochain objectif").
     * @param {string} gradeKey
     * @returns {object|null}
     */
    getNextGrade: function (gradeKey) {
      var order = ['alpha', 'local', 'national', 'fij', 'fis'];
      var idx = order.indexOf(gradeKey);
      if (idx === -1 || idx >= order.length - 1) return null;
      return global.JCIAuth.getGradeInfo(order[idx + 1]);
    },

    /* ════════════════════════════════════════════════════════════
       ÉTAPE 4 — ADAPTATION DE L'UI SELON LE RÔLE
    ════════════════════════════════════════════════════════════ */

    /**
     * Applique les règles de visibilité à tous les éléments portant
     * les attributs data-auth-* dans le DOM.
     *
     * Attributs supportés :
     *   data-auth-min-role="2"        → masque si rôle < 2
     *   data-auth-permission="admin:users:view"  → masque si permission absente
     *   data-auth-logged-in           → masque si non connecté
     *   data-auth-logged-out          → masque si connecté
     *   data-auth-grade="alpha"       → masque si grade ≠ alpha (exact)
     *   data-auth-min-grade="local"   → masque si grade inférieur à local
     */
    applyUIRules: function () {
      var auth    = global.JCIAuth;
      var session = auth.getSession();
      var role    = auth.getCurrentRole();
      var GRADE_ORDER = ['alpha', 'local', 'national', 'fij', 'fis'];

      /* Helper : index d'un grade dans la hiérarchie */
      function gradeIndex(key) {
        var i = GRADE_ORDER.indexOf(key);
        return i === -1 ? 0 : i;
      }

      var currentGradeIdx = session ? gradeIndex(session.grade) : -1;

      /* ── data-auth-min-role ─────────────────────────────── */
      document.querySelectorAll('[data-auth-min-role]').forEach(function (el) {
        var minRole = parseInt(el.getAttribute('data-auth-min-role'), 10);
        if (isNaN(minRole) || role < minRole) {
          el.hidden = true;
          el.setAttribute('aria-hidden', 'true');
        } else {
          el.hidden = false;
          el.removeAttribute('aria-hidden');
        }
      });

      /* ── data-auth-permission ───────────────────────────── */
      document.querySelectorAll('[data-auth-permission]').forEach(function (el) {
        var perm = el.getAttribute('data-auth-permission');
        if (!auth.hasPermission(perm)) {
          el.hidden = true;
          el.setAttribute('aria-hidden', 'true');
        } else {
          el.hidden = false;
          el.removeAttribute('aria-hidden');
        }
      });

      /* ── data-auth-logged-in ────────────────────────────── */
      document.querySelectorAll('[data-auth-logged-in]').forEach(function (el) {
        if (!session) {
          el.hidden = true;
          el.setAttribute('aria-hidden', 'true');
        } else {
          el.hidden = false;
          el.removeAttribute('aria-hidden');
        }
      });

      /* ── data-auth-sans-ol : masqué aux membres qui ont déjà une OL ── */
      document.querySelectorAll('[data-auth-sans-ol]').forEach(function (el) {
        el.hidden = !!(session && session.role >= 1 && session.olId);
      });

      /* ── data-auth-logged-out ───────────────────────────── */
      document.querySelectorAll('[data-auth-logged-out]').forEach(function (el) {
        if (session) {
          el.hidden = true;
          el.setAttribute('aria-hidden', 'true');
        } else {
          el.hidden = false;
          el.removeAttribute('aria-hidden');
        }
      });

      /* ── data-auth-grade (exact) ────────────────────────── */
      document.querySelectorAll('[data-auth-grade]').forEach(function (el) {
        var g = el.getAttribute('data-auth-grade');
        if (!session || session.grade !== g) {
          el.hidden = true;
          el.setAttribute('aria-hidden', 'true');
        } else {
          el.hidden = false;
          el.removeAttribute('aria-hidden');
        }
      });

      /* ── data-auth-min-grade ────────────────────────────── */
      document.querySelectorAll('[data-auth-min-grade]').forEach(function (el) {
        var minKey = el.getAttribute('data-auth-min-grade');
        var minIdx = gradeIndex(minKey);
        if (currentGradeIdx < minIdx) {
          el.hidden = true;
          el.setAttribute('aria-hidden', 'true');
        } else {
          el.hidden = false;
          el.removeAttribute('aria-hidden');
        }
      });
    },

    /**
     * Met à jour les éléments d'interface affichant les informations
     * de l'utilisateur connecté (nom, grade, heures, OL…).
     *
     * Attributs supportés :
     *   data-auth-display="prenom"    → textContent = session.prenom
     *   data-auth-display="nomComplet"→ textContent = "Prénom NOM"
     *   data-auth-display="grade"     → libellé du grade
     *   data-auth-display="heures"    → ex : "18,5 h"
     *   data-auth-display="ol"        → nom de l'OL
     *   data-auth-display="role"      → libellé du rôle
     *   data-auth-display="avatar"    → textContent = initiales
     */
    populateUserInfo: function () {
      var session = global.JCIAuth.getSession();
      if (!session) return;

      var gradeInfo = global.JCIAuth.getGradeInfo(session.grade);

      var displayMap = {
        'prenom'    : session.prenom,
        'nom'       : session.nom,
        'nomComplet': (session.prenom + ' ' + session.nom).trim(),
        'email'     : session.email,
        'grade'     : gradeInfo ? gradeInfo.label : (session.nif ? 'Grade à préciser' : session.role === 0 ? 'Visiteur' : 'Membre (sans grade)'),
        'heures'    : String(session.heures || 0).replace('.', ',') + ' h',
        'ol'        : session.ol ? (session.ol === 'INF' ? 'Institut National de Formation' : 'JCI ' + session.ol) : 'Organisation locale à préciser',
        'role'      : global.JCIAuth.getRoleLabel(session.role),
        'avatar'    : session.avatar,
        'genre'     : session.genre === 'femme' ? 'Femme' : session.genre === 'homme' ? 'Homme' : 'À préciser',
        'profession': session.profession || 'À préciser'
      };

      document.querySelectorAll('[data-auth-display]').forEach(function (el) {
        var key = el.getAttribute('data-auth-display');
        if (key === 'avatar' && session.photoUrl) {
          el.textContent = '';
          var img = document.createElement('img');
          img.src = session.photoUrl; img.alt = '';
          img.style.cssText = 'width:100%;height:100%;object-fit:cover;border-radius:50%;display:block';
          img.onerror = function () { el.textContent = session.avatar; };
          el.appendChild(img);
        } else if (displayMap[key] !== undefined) {
          el.textContent = displayMap[key];
        }
      });

      /* Colorier les éléments portant data-auth-grade-color */
      document.querySelectorAll('[data-auth-grade-color]').forEach(function (el) {
        if (gradeInfo) el.style.color = gradeInfo.color;
      });
    },

    /**
     * Met à jour le bouton de connexion dans la navbar :
     *  — non connecté  → "Se connecter" (lien vers login.html)
     *  — connecté      → nom + lien profil + bouton déconnexion
     */
    updateNavbar: function () {
      var session = global.JCIAuth.getSession();
      var loginBtn = document.querySelector('.navbar__btn-login');
      if (!loginBtn) return;

      if (!session) {
        loginBtn.href        = CONFIG.LOGIN_PAGE;
        loginBtn.textContent = 'Se connecter';
        loginBtn.setAttribute('aria-label', 'Se connecter à la plateforme');
      } else {
        loginBtn.href = CONFIG.PROFILE_PAGE;
        loginBtn.innerHTML = session.photoUrl
          ? '<img class="navbar__btn-photo" src="' + escapeHtml(session.photoUrl) + '" alt="" width="26" height="26">' +
            escapeHtml((session.prenom || session.nom || 'Mon espace').split(' ')[0])
          : '<svg class="navbar__btn-icon" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">' +
          '<path fill-rule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clip-rule="evenodd"/></svg>' +
          escapeHtml((session.prenom || session.nom || 'Mon espace').split(' ')[0]);
        loginBtn.classList.toggle('navbar__btn-login--photo', !!session.photoUrl);
        loginBtn.setAttribute('aria-label', 'Mon profil — ' + (session.prenom + ' ' + session.nom).trim());
      }

      /* Lien admin : visible uniquement si rôle >= COORDINATEUR (espace OL) */
      var adminLinks = document.querySelectorAll('a[href="admin.html"]');
      adminLinks.forEach(function (link) {
        if (session && session.role >= ROLES.COORDINATEUR) {
          link.hidden = false;
          link.removeAttribute('aria-hidden');
        } else {
          link.hidden = true;
          link.setAttribute('aria-hidden', 'true');
        }
      });
    },

    /* ════════════════════════════════════════════════════════════
       ÉTAPE 6 — INITIALISATION AUTOMATIQUE
    ════════════════════════════════════════════════════════════ */

    /**
     * Point d'entrée principal.
     * À appeler sur chaque page après le chargement du DOM :
     *
     *   <script src="js/auth.js"></script>
     *   <!-- auth.js s'auto-initialise via DOMContentLoaded -->
     *
     * Effectue dans l'ordre :
     *   1. Protège la page si nécessaire (guardCurrentPage)
     *   2. Met à jour la navbar (bouton connexion, lien admin)
     *   3. Applique les règles de visibilité data-auth-*
     *   4. Injecte les informations utilisateur data-auth-display
     */
    init: function () {
      var auth = global.JCIAuth;
      var page = (window.location.pathname.split('/').pop() || 'index.html');
      var minRole = CONFIG.PROTECTED_PAGES[page];
      var root = document.documentElement;

      function render() {
        auth.updateNavbar();
        auth.applyUIRules();
        auth.populateUserInfo();
        try { document.dispatchEvent(new CustomEvent('jci:auth', { detail: auth.getSession() })); } catch (e) { /* IE */ }
      }

      /* Page protégée sans session en cache : on masque le temps de vérifier */
      var cached = auth.getSession();
      if (minRole !== undefined && !cached) root.style.visibility = 'hidden';
      if (minRole !== undefined && cached && cached.role < minRole) { auth.requireAuth(minRole); return; }

      render();

      auth.refresh().then(function (s) {
        render();
        if (minRole !== undefined) {
          if (auth.requireAuth(minRole)) root.style.visibility = '';
        }
      });

      var client = sb();
      if (client) {
        client.auth.onAuthStateChange(function (evt) {
          if (evt === 'SIGNED_OUT') { writeCache(null); render(); if (minRole !== undefined) auth.requireAuth(minRole); }
          if (evt === 'PASSWORD_RECOVERY') { try { document.dispatchEvent(new CustomEvent('jci:recovery')); } catch (e) { /* */ } }
        });
      }
    }
  };

  /* ══════════════════════════════════════════════════════════════
     AUTO-INITIALISATION au DOMContentLoaded
     → auth.js peut être inclus dans <head> ou en fin de <body>
  ══════════════════════════════════════════════════════════════ */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      global.JCIAuth.init();
    });
  } else {
    /* DOM déjà prêt (script en bas de body) */
    global.JCIAuth.init();
  }

}(window));
