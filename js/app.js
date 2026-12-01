/**
 * ════════════════════════════════════════════════════════════════════
 *  JCI TOGO — Institut National de Formation (INF)
 *  FICHIER : js/app.js — Logique métier & notifications
 *  Dépendances : js/auth.js (doit être chargé avant)
 * ════════════════════════════════════════════════════════════════════
 *
 *  ÉTAPE 1 — Structure & API wrapper
 *    · Namespace global  window.JCIApp
 *    · Base de données en mémoire (prototype)
 *    · Couche API simulée : _api(method, endpoint, data)
 *    · Gestion centralisée des erreurs
 *
 * ════════════════════════════════════════════════════════════════════
 */

(function (global) {
  'use strict';

  /* ══════════════════════════════════════════════════════════════
     1-A  BASE DE DONNÉES EN MÉMOIRE (prototype)
     Simule les réponses d'un serveur REST.
  ══════════════════════════════════════════════════════════════ */

  var _db = {

    /* ── Formations ─────────────────────────────────────────── */
    formations: [
      {
        id: 'frm-001', slug: 'leadership-communication',
        titre: 'Leadership & Communication',
        theme: 'leadership', duree: 16, capacite: 35,
        statut: 'active',   /* active | draft | full | archived */
        formateur: 'Admin DÉMO',
        dates: ['2027-06-14', '2027-06-15'],
        lieu: 'Lomé — Salle INF',
        inscrits: [
          'usr-001','usr-004','usr-005'   /* IDs utilisateurs */
        ],
        description: 'Développer son style de leadership et maîtriser la communication interpersonnelle dans le contexte JCI.',
        heuresValidees: 16
      },
      {
        id: 'frm-002', slug: 'techniques-formation',
        titre: 'Techniques de Formation',
        theme: 'pedagogie', duree: 12, capacite: 35,
        statut: 'full',
        formateur: 'Contenu DÉMO',
        dates: ['2027-05-10', '2027-05-11'],
        lieu: 'Lomé — Salle INF',
        inscrits: [], /* simplifié */
        description: 'Maîtriser les méthodes pédagogiques adultes et animer des sessions de formation efficaces.',
        heuresValidees: 12
      },
      {
        id: 'frm-003', slug: 'gestion-projet',
        titre: 'Gestion de Projet',
        theme: 'management', duree: 8, capacite: 30,
        statut: 'active',
        formateur: 'Coordo DÉMO',
        dates: ['2027-06-21'],
        lieu: 'Lomé — Salle INF',
        inscrits: ['usr-004'],
        description: 'Planifier, piloter et évaluer des projets à impact communautaire selon la méthodologie JCI.',
        heuresValidees: 8
      },
      {
        id: 'frm-004', slug: 'entrepreneuriat-social',
        titre: 'Entrepreneuriat Social',
        theme: 'entrepreneuriat', duree: 10, capacite: 25,
        statut: 'active',
        formateur: 'Formateur DÉMO E',
        dates: ['2027-07-05', '2027-07-06'],
        lieu: 'Kara — Centre JCI',
        inscrits: [],
        description: 'Concevoir et lancer un projet d\'entrepreneuriat à impact social dans sa communauté.',
        heuresValidees: 10
      },
      {
        id: 'frm-005', slug: 'jci-international-standards',
        titre: 'JCI International Standards',
        theme: 'jci', duree: 6, capacite: 20,
        statut: 'draft',
        formateur: 'Formateur DÉMO C',
        dates: [],
        lieu: 'À définir',
        inscrits: [],
        description: 'Comprendre les normes, programmes et outils de la JCI Internationale.',
        heuresValidees: 6
      }
    ],

    /* ── Certifications ─────────────────────────────────────── */
    certifications: [
      {
        id: 'cert-001', userId: 'usr-001',
        gradeActuel: 'alpha', gradeDemande: 'local',
        heures: 18.5, statut: 'pending',
        dateSoumission: '2027-05-20',
        documents: ['rapport_activites.pdf', 'attestation_ol.pdf'],
        commentaire: ''
      },
      {
        id: 'cert-002', userId: 'usr-004',
        gradeActuel: 'alpha', gradeDemande: 'local',
        heures: 15.5, statut: 'pending',
        dateSoumission: '2027-05-18',
        documents: ['rapport_activites.pdf'],
        commentaire: ''
      },
      {
        id: 'cert-003', userId: 'usr-003',
        gradeActuel: 'local', gradeDemande: 'national',
        heures: 32.0, statut: 'review',
        dateSoumission: '2027-05-15',
        documents: ['rapport_activites.pdf', 'attestation_ol.pdf', 'lettre_recommandation.pdf'],
        commentaire: ''
      },
      {
        id: 'cert-004', userId: 'usr-004',
        gradeActuel: 'national', gradeDemande: 'fij',
        heures: 10.5, statut: 'approved',
        dateSoumission: '2027-05-12',
        dateTraitement: '2027-05-26',
        documents: ['rapport_activites.pdf'],
        commentaire: 'Dossier complet et validé.'
      }
    ],

    /* ── Notifications utilisateur (en mémoire) ─────────────── */
    notifications: [
      {
        id: 'notif-001', userId: 'usr-001', lu: false,
        type: 'success',  /* success | info | warning | error */
        titre: 'Inscription confirmée',
        message: 'Votre inscription à «&nbsp;Leadership &amp; Communication&nbsp;» a été enregistrée.',
        date: '2027-05-20T09:42:00',
        lien: 'formations.html'
      },
      {
        id: 'notif-002', userId: 'usr-001', lu: false,
        type: 'info',
        titre: 'Rappel : session dans 3 jours',
        message: 'La session «&nbsp;Leadership &amp; Communication&nbsp;» débute le 14 juin 2027.',
        date: '2027-06-11T08:00:00',
        lien: 'formations.html'
      },
      {
        id: 'notif-003', userId: 'usr-001', lu: true,
        type: 'warning',
        titre: 'Dossier de certification incomplet',
        message: 'Votre dossier de certification est en attente de pièce justificative.',
        date: '2027-05-18T14:00:00',
        lien: 'certification.html'
      }
    ]
  };

  /* ══════════════════════════════════════════════════════════════
     1-B  COUCHE API SIMULÉE
     Imite un client REST avec délai réseau et codes d'état HTTP.
  ══════════════════════════════════════════════════════════════ */

  /**
   * Simule un appel API asynchrone.
   * Retourne une Promise qui résout en { ok, status, data } ou rejette.
   *
   * @param {string} method    — 'GET' | 'POST' | 'PUT' | 'DELETE'
   * @param {string} endpoint  — ex : '/formations/frm-001/enroll'
   * @param {object} [body]    — données à envoyer
   * @param {number} [delay]   — délai simulé en ms (défaut : 200)
   * @returns {Promise<{ok:boolean, status:number, data:*}>}
   */
  function _api(method, endpoint, body, delay) {
    return new Promise(function (resolve, reject) {
      var ms = delay !== undefined ? delay : 200;

      setTimeout(function () {
        try {
          var result = _routeRequest(method, endpoint, body);
          resolve(result);
        } catch (err) {
          reject({ ok: false, status: 500, data: { message: err.message || 'Erreur interne.' } });
        }
      }, ms);
    });
  }

  /**
   * Routeur interne — dispatche vers le bon handler.
   * @param {string} method
   * @param {string} endpoint
   * @param {object} body
   * @returns {{ ok:boolean, status:number, data:* }}
   */
  function _routeRequest(method, endpoint, body) {
    var parts = endpoint.replace(/^\//, '').split('/');
    var resource = parts[0];   /* 'formations', 'certifications', 'notifications' */
    var id       = parts[1];   /* identifiant de ressource */
    var action   = parts[2];   /* sous-action : 'enroll', 'unenroll', 'approve'… */

    /* ── GET /formations ─────────────────────────────────── */
    if (method === 'GET' && resource === 'formations' && !id) {
      return { ok: true, status: 200, data: _db.formations.slice() };
    }

    /* ── GET /formations/:id ─────────────────────────────── */
    if (method === 'GET' && resource === 'formations' && id && !action) {
      var frm = _findById(_db.formations, id);
      if (!frm) return { ok: false, status: 404, data: { message: 'Formation introuvable.' } };
      return { ok: true, status: 200, data: _clone(frm) };
    }

    /* ── POST /formations/:id/enroll ─────────────────────── */
    if (method === 'POST' && resource === 'formations' && action === 'enroll') {
      return _handleEnroll(id, body);
    }

    /* ── DELETE /formations/:id/unenroll ─────────────────── */
    if (method === 'DELETE' && resource === 'formations' && action === 'unenroll') {
      return _handleUnenroll(id, body);
    }

    /* ── GET /certifications ─────────────────────────────── */
    if (method === 'GET' && resource === 'certifications' && !id) {
      var userId = body && body.userId;
      var certs  = userId
        ? _db.certifications.filter(function (c) { return c.userId === userId; })
        : _db.certifications.slice();
      return { ok: true, status: 200, data: certs };
    }

    /* ── POST /certifications ────────────────────────────── */
    if (method === 'POST' && resource === 'certifications' && !id) {
      return _handleCertSubmit(body);
    }

    /* ── PUT /certifications/:id/approve ─────────────────── */
    if (method === 'PUT' && resource === 'certifications' && action === 'approve') {
      return _handleCertDecision(id, 'approved', body);
    }

    /* ── PUT /certifications/:id/refuse ──────────────────── */
    if (method === 'PUT' && resource === 'certifications' && action === 'refuse') {
      return _handleCertDecision(id, 'refused', body);
    }

    /* ── GET /notifications ──────────────────────────────── */
    if (method === 'GET' && resource === 'notifications') {
      var uid = body && body.userId;
      var notifs = uid
        ? _db.notifications.filter(function (n) { return n.userId === uid; })
        : _db.notifications.slice();
      return { ok: true, status: 200, data: notifs };
    }

    /* ── PUT /notifications/:id/read ─────────────────────── */
    if (method === 'PUT' && resource === 'notifications' && action === 'read') {
      return _handleMarkRead(id);
    }

    /* ── PUT /notifications/read-all ─────────────────────── */
    if (method === 'PUT' && resource === 'notifications' && id === 'read-all') {
      return _handleMarkAllRead(body);
    }

    return { ok: false, status: 404, data: { message: 'Endpoint introuvable : ' + method + ' /' + endpoint } };
  }

  /* ── Helpers internes ────────────────────────────────────── */
  function _findById(arr, id) {
    for (var i = 0; i < arr.length; i++) {
      if (arr[i].id === id) return arr[i];
    }
    return null;
  }
  function _clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  /* ══════════════════════════════════════════════════════════════
     EXPORT PARTIEL (complété aux étapes suivantes)
  ══════════════════════════════════════════════════════════════ */
  /* ══════════════════════════════════════════════════════════════
     ÉTAPE 2 — WORKFLOW FORMATIONS
     Handlers internes + méthodes publiques
  ══════════════════════════════════════════════════════════════ */

  /* ── Handler interne : inscription ──────────────────────── */
  function _handleEnroll(formationId, body) {
    var userId = body && body.userId;
    if (!userId) return { ok: false, status: 400, data: { message: 'userId manquant.' } };

    var frm = _findById(_db.formations, formationId);
    if (!frm) return { ok: false, status: 404, data: { message: 'Formation introuvable.' } };

    if (frm.statut === 'archived' || frm.statut === 'draft') {
      return { ok: false, status: 403, data: { message: 'Inscription impossible — formation ' + frm.statut + '.' } };
    }
    if (frm.inscrits.indexOf(userId) !== -1) {
      return { ok: false, status: 409, data: { message: 'Vous êtes déjà inscrit à cette formation.' } };
    }
    if (frm.inscrits.length >= frm.capacite) {
      return { ok: false, status: 409, data: { message: 'La formation est complète (capacité atteinte).' } };
    }

    frm.inscrits.push(userId);
    if (frm.inscrits.length >= frm.capacite) frm.statut = 'full';

    /* Créer une notification de confirmation */
    _addNotification(userId, {
      type   : 'success',
      titre  : 'Inscription confirmée',
      message: 'Votre inscription à « ' + frm.titre + ' » a été enregistrée.',
      lien   : 'formations.html'
    });

    return { ok: true, status: 201, data: { formation: _clone(frm), message: 'Inscription réussie.' } };
  }

  /* ── Handler interne : désinscription ───────────────────── */
  function _handleUnenroll(formationId, body) {
    var userId = body && body.userId;
    if (!userId) return { ok: false, status: 400, data: { message: 'userId manquant.' } };

    var frm = _findById(_db.formations, formationId);
    if (!frm) return { ok: false, status: 404, data: { message: 'Formation introuvable.' } };

    var idx = frm.inscrits.indexOf(userId);
    if (idx === -1) {
      return { ok: false, status: 409, data: { message: 'Vous n\'êtes pas inscrit à cette formation.' } };
    }

    frm.inscrits.splice(idx, 1);
    /* Remettre "active" si la formation était "full" */
    if (frm.statut === 'full' && frm.inscrits.length < frm.capacite) {
      frm.statut = 'active';
    }

    return { ok: true, status: 200, data: { message: 'Désinscription effectuée.' } };
  }

  /* ── Méthodes publiques : Formations ────────────────────── */

  /**
   * Récupère toutes les formations (filtre optionnel).
   * @param {{ theme?:string, statut?:string }} [filters]
   * @returns {Promise}
   */
  function getFormations(filters) {
    return _api('GET', '/formations').then(function (res) {
      if (!res.ok || !filters) return res;
      var data = res.data.filter(function (f) {
        var okTheme  = !filters.theme  || f.theme  === filters.theme;
        var okStatut = !filters.statut || f.statut === filters.statut;
        return okTheme && okStatut;
      });
      return { ok: true, status: 200, data: data };
    });
  }

  /**
   * S'inscrire à une formation.
   * @param {string} formationId
   * @returns {Promise}
   */
  function enrollFormation(formationId) {
    var session = global.JCIAuth && global.JCIAuth.getSession();
    if (!session) return Promise.reject({ ok: false, status: 401, data: { message: 'Non connecté.' } });
    return _api('POST', '/formations/' + formationId + '/enroll', { userId: session.userId });
  }

  /**
   * Se désinscrire d'une formation.
   * @param {string} formationId
   * @returns {Promise}
   */
  function unenrollFormation(formationId) {
    var session = global.JCIAuth && global.JCIAuth.getSession();
    if (!session) return Promise.reject({ ok: false, status: 401, data: { message: 'Non connecté.' } });
    return _api('DELETE', '/formations/' + formationId + '/unenroll', { userId: session.userId });
  }

  /**
   * Vérifie si l'utilisateur courant est inscrit à une formation.
   * @param {string} formationId
   * @returns {boolean}
   */
  function isEnrolled(formationId) {
    var session = global.JCIAuth && global.JCIAuth.getSession();
    if (!session) return false;
    var frm = _findById(_db.formations, formationId);
    return frm ? frm.inscrits.indexOf(session.userId) !== -1 : false;
  }

  /**
   * Retourne les formations auxquelles l'utilisateur courant est inscrit.
   * @returns {object[]}
   */
  function getMyFormations() {
    var session = global.JCIAuth && global.JCIAuth.getSession();
    if (!session) return [];
    return _db.formations.filter(function (f) {
      return f.inscrits.indexOf(session.userId) !== -1;
    }).map(_clone);
  }

  /* ══════════════════════════════════════════════════════════════
     ÉTAPE 3 — WORKFLOW CERTIFICATIONS
  ══════════════════════════════════════════════════════════════ */

  /* ── Handler interne : soumission ───────────────────────── */
  function _handleCertSubmit(body) {
    if (!body || !body.userId) {
      return { ok: false, status: 400, data: { message: 'userId manquant.' } };
    }

    var auth   = global.JCIAuth;
    var grades = auth ? auth.GRADES : null;

    /* Vérifier qu'il n'y a pas déjà une demande en attente */
    var existing = _db.certifications.filter(function (c) {
      return c.userId === body.userId && (c.statut === 'pending' || c.statut === 'review');
    });
    if (existing.length > 0) {
      return { ok: false, status: 409, data: { message: 'Une demande est déjà en cours de traitement.' } };
    }

    /* Vérifier les heures requises */
    /* Heures requises : lues dans js/regles-grades.js si présent */
    var GRADE_HOURS = { alpha: 0, local: 25, national: 30, fij: 30, fis: 40 };
    if (global.JCI_REGLES) {
      global.JCI_REGLES.grades.forEach(function (g) { GRADE_HOURS[g.cle] = g.heures; });
    }
    var required = GRADE_HOURS[body.gradeDemande];
    if (required === undefined) {
      return { ok: false, status: 400, data: { message: 'Grade demandé invalide.' } };
    }
    if ((body.heures || 0) < required) {
      return {
        ok: false, status: 422,
        data: { message: 'Heures insuffisantes. Requis : ' + required + ' h. Validées : ' + (body.heures || 0) + ' h.' }
      };
    }

    /* Créer la demande */
    var newCert = {
      id              : 'cert-' + Date.now(),
      userId          : body.userId,
      gradeActuel     : body.gradeActuel,
      gradeDemande    : body.gradeDemande,
      heures          : body.heures,
      statut          : 'pending',
      dateSoumission  : new Date().toISOString().slice(0, 10),
      documents       : body.documents || [],
      commentaire     : ''
    };
    _db.certifications.push(newCert);

    /* Notification à l'utilisateur */
    _addNotification(body.userId, {
      type   : 'info',
      titre  : 'Demande de certification soumise',
      message: 'Votre dossier pour le grade « ' + body.gradeDemande + ' » est en cours d\'examen.',
      lien   : 'certification.html'
    });

    return { ok: true, status: 201, data: { certification: _clone(newCert), message: 'Demande enregistrée.' } };
  }

  /* ── Handler interne : décision admin ───────────────────── */
  function _handleCertDecision(certId, decision, body) {
    var cert = _findById(_db.certifications, certId);
    if (!cert) return { ok: false, status: 404, data: { message: 'Certification introuvable.' } };
    if (cert.statut !== 'pending' && cert.statut !== 'review') {
      return { ok: false, status: 409, data: { message: 'Cette demande a déjà été traitée.' } };
    }

    cert.statut         = decision;   /* 'approved' | 'refused' */
    cert.dateTraitement = new Date().toISOString().slice(0, 10);
    cert.commentaire    = (body && body.commentaire) || '';

    /* Notification à l'utilisateur concerné */
    var isApproved = decision === 'approved';
    _addNotification(cert.userId, {
      type   : isApproved ? 'success' : 'error',
      titre  : isApproved ? 'Certification approuvée !' : 'Certification refusée',
      message: isApproved
        ? 'Félicitations ! Votre grade « ' + cert.gradeDemande + ' » a été validé.'
        : 'Votre demande de grade « ' + cert.gradeDemande + ' » a été refusée. ' + cert.commentaire,
      lien   : 'certification.html'
    });

    /* Si approuvée, mettre à jour le grade de l'utilisateur en session */
    if (isApproved && global.JCIAuth) {
      var session = global.JCIAuth.getSession();
      if (session && session.userId === cert.userId) {
        global.JCIAuth.updateSession('grade', cert.gradeDemande);
      }
    }

    return { ok: true, status: 200, data: { certification: _clone(cert) } };
  }

  /* ── Méthodes publiques : Certifications ────────────────── */

  /**
   * Soumet une demande de certification pour l'utilisateur connecté.
   * @param {{ gradeDemande:string, documents?:string[] }} data
   * @returns {Promise}
   */
  function submitCertification(data) {
    var session = global.JCIAuth && global.JCIAuth.getSession();
    if (!session) return Promise.reject({ ok: false, status: 401, data: { message: 'Non connecté.' } });

    var payload = {
      userId      : session.userId,
      gradeActuel : session.grade,
      gradeDemande: data.gradeDemande,
      heures      : session.heures,
      documents   : data.documents || []
    };
    return _api('POST', '/certifications', payload);
  }

  /**
   * Récupère les certifications de l'utilisateur connecté.
   * @returns {Promise}
   */
  function getMyCertifications() {
    var session = global.JCIAuth && global.JCIAuth.getSession();
    if (!session) return Promise.reject({ ok: false, status: 401, data: { message: 'Non connecté.' } });
    return _api('GET', '/certifications', { userId: session.userId });
  }

  /**
   * Retourne le pourcentage de progression vers le grade suivant.
   * @returns {{ pct:number, current:object|null, next:object|null, heures:number }}
   */
  function getCertificationProgress() {
    var session = global.JCIAuth && global.JCIAuth.getSession();
    if (!session) return { pct: 0, current: null, next: null, heures: 0 };

    var auth    = global.JCIAuth;
    var current = auth.getGradeInfo(session.grade);
    var next    = auth.getNextGrade(session.grade);
    var heures  = session.heures || 0;

    if (!next) return { pct: 100, current: current, next: null, heures: heures };

    var from = current ? current.hours : 0;
    var to   = next.hours;
    var pct  = Math.min(100, Math.max(0, ((heures - from) / (to - from)) * 100));

    return { pct: Math.round(pct * 10) / 10, current: current, next: next, heures: heures };
  }

  /* ══════════════════════════════════════════════════════════════
     ÉTAPE 4 — SYSTÈME DE NOTIFICATIONS
  ══════════════════════════════════════════════════════════════ */

  /* ── Helper interne : ajouter une notification ─────────── */
  function _addNotification(userId, opts) {
    var notif = {
      id     : 'notif-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
      userId : userId,
      lu     : false,
      type   : opts.type   || 'info',
      titre  : opts.titre  || '',
      message: opts.message|| '',
      date   : new Date().toISOString(),
      lien   : opts.lien   || ''
    };
    _db.notifications.unshift(notif); /* plus récent en premier */
    /* Mettre à jour le badge si c'est l'utilisateur courant */
    var session = global.JCIAuth && global.JCIAuth.getSession();
    if (session && session.userId === userId) {
      _updateNotifBadge();
    }
    return notif;
  }

  /* ── Handler interne : marquer comme lu ─────────────────── */
  function _handleMarkRead(notifId) {
    var notif = _findById(_db.notifications, notifId);
    if (!notif) return { ok: false, status: 404, data: { message: 'Notification introuvable.' } };
    notif.lu = true;
    _updateNotifBadge();
    return { ok: true, status: 200, data: _clone(notif) };
  }

  /* ── Handler interne : tout marquer comme lu ────────────── */
  function _handleMarkAllRead(body) {
    var userId = body && body.userId;
    _db.notifications.forEach(function (n) {
      if (!userId || n.userId === userId) n.lu = true;
    });
    _updateNotifBadge();
    return { ok: true, status: 200, data: { message: 'Toutes les notifications marquées comme lues.' } };
  }

  /* ── Badge compteur de notifications ────────────────────── */
  function _updateNotifBadge() {
    var session = global.JCIAuth && global.JCIAuth.getSession();
    var count = 0;
    if (session) {
      _db.notifications.forEach(function (n) {
        if (n.userId === session.userId && !n.lu) count++;
      });
    }
    /* Mettre à jour tous les badges dans le DOM */
    document.querySelectorAll('[data-notif-badge]').forEach(function (el) {
      el.textContent = count > 0 ? (count > 99 ? '99+' : String(count)) : '';
      el.hidden = count === 0;
      el.setAttribute('aria-label', count + ' notification' + (count > 1 ? 's' : '') + ' non lue' + (count > 1 ? 's' : ''));
    });
  }

  /* ── Toast UI ────────────────────────────────────────────── */
  var _toastContainer = null;

  function _ensureToastContainer() {
    if (_toastContainer) return _toastContainer;
    _toastContainer = document.createElement('div');
    _toastContainer.id = 'toastContainer';
    _toastContainer.setAttribute('role', 'region');
    _toastContainer.setAttribute('aria-label', 'Notifications');
    _toastContainer.setAttribute('aria-live', 'polite');
    _toastContainer.setAttribute('aria-atomic', 'false');
    _toastContainer.style.cssText = [
      'position:fixed', 'bottom:1.5rem', 'right:1.5rem',
      'z-index:9999', 'display:flex', 'flex-direction:column',
      'gap:.6rem', 'max-width:360px', 'width:calc(100vw - 3rem)'
    ].join(';');
    document.body.appendChild(_toastContainer);
    return _toastContainer;
  }

  var TOAST_COLORS = {
    success: { bg: '#F0FDF4', border: '#16A34A', icon: '#16A34A', bar: '#16A34A' },
    error  : { bg: '#FEF2F2', border: '#DC2626', icon: '#DC2626', bar: '#DC2626' },
    warning: { bg: '#FFFBEB', border: '#D97706', icon: '#D97706', bar: '#D97706' },
    info   : { bg: '#EFF6FF', border: '#2563EB', icon: '#2563EB', bar: '#2563EB' }
  };

  var TOAST_ICONS = {
    success: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>',
    error  : '<circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>',
    warning: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    info   : '<circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>'
  };

  /**
   * Affiche un toast.
   * @param {string} message
   * @param {'success'|'error'|'warning'|'info'} [type='info']
   * @param {number} [duration=4000]  ms avant fermeture auto (0 = manuel)
   */
  function showToast(message, type, duration) {
    var t     = type || 'info';
    var dur   = duration !== undefined ? duration : 4000;
    var c     = TOAST_COLORS[t] || TOAST_COLORS.info;
    var icon  = TOAST_ICONS[t]  || TOAST_ICONS.info;
    var wrap  = _ensureToastContainer();

    var el = document.createElement('div');
    el.setAttribute('role', 'alert');
    el.style.cssText = [
      'background:' + c.bg,
      'border:1px solid ' + c.border,
      'border-radius:12px',
      'padding:.75rem 1rem',
      'box-shadow:0 4px 20px rgba(0,0,0,.12)',
      'display:flex', 'align-items:flex-start', 'gap:.65rem',
      'position:relative', 'overflow:hidden',
      'opacity:0', 'transform:translateY(8px)',
      'transition:opacity .25s ease, transform .25s ease',
      'font-family:Inter,system-ui,sans-serif', 'font-size:.82rem',
      'color:#1E293B', 'line-height:1.45'
    ].join(';');

    el.innerHTML =
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="' + c.icon + '" stroke-width="2" style="flex-shrink:0;margin-top:.05rem" aria-hidden="true">' + icon + '</svg>' +
      '<span style="flex:1">' + message + '</span>' +
      '<button style="background:none;border:none;cursor:pointer;padding:.1rem;color:#94A3B8;margin-left:.25rem;flex-shrink:0" aria-label="Fermer">' +
        '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>' +
      '</button>';

    /* Barre de progression */
    if (dur > 0) {
      var bar = document.createElement('div');
      bar.style.cssText = 'position:absolute;bottom:0;left:0;height:3px;background:' + c.bar + ';border-radius:0 0 12px 12px;width:100%;transform-origin:left;transition:transform ' + (dur / 1000) + 's linear';
      el.appendChild(bar);
    }

    wrap.appendChild(el);

    /* Apparition */
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        el.style.opacity   = '1';
        el.style.transform = 'translateY(0)';
        if (dur > 0) {
          var barEl = el.querySelector('div');
          if (barEl) barEl.style.transform = 'scaleX(0)';
        }
      });
    });

    /* Fermeture */
    function close() {
      el.style.opacity   = '0';
      el.style.transform = 'translateY(8px)';
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 280);
    }

    el.querySelector('button').addEventListener('click', close);
    if (dur > 0) setTimeout(close, dur);

    return { close: close };
  }

  /* ── Feed de notifications (panneau déroulant) ──────────── */

  /**
   * Bascule l'affichage du panneau de notifications.
   * Le panneau est créé dynamiquement s'il n'existe pas.
   */
  function toggleNotifPanel() {
    var existing = document.getElementById('notifPanel');
    if (existing) {
      existing.remove();
      return;
    }

    var session = global.JCIAuth && global.JCIAuth.getSession();
    var notifs  = session
      ? _db.notifications.filter(function (n) { return n.userId === session.userId; })
      : [];

    var panel = document.createElement('div');
    panel.id = 'notifPanel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Notifications');
    panel.setAttribute('aria-modal', 'false');
    panel.style.cssText = [
      'position:fixed', 'top:calc(64px + 36px + .5rem)', 'right:1rem',
      'width:340px', 'max-height:480px',
      'background:#fff', 'border:1px solid #E2E8F0',
      'border-radius:14px', 'box-shadow:0 8px 32px rgba(0,0,0,.15)',
      'z-index:9990', 'overflow:hidden', 'display:flex', 'flex-direction:column',
      'font-family:Inter,system-ui,sans-serif'
    ].join(';');

    /* En-tête */
    var header = document.createElement('div');
    header.style.cssText = 'display:flex;align-items:center;justify-content:space-between;padding:.75rem 1rem;border-bottom:1px solid #E2E8F0';
    header.innerHTML =
      '<strong style="font-size:.88rem;color:#0B1F3A">Notifications</strong>' +
      '<button id="notifMarkAll" style="font-size:.72rem;color:#C4922A;background:none;border:none;cursor:pointer;font-family:inherit;font-weight:600">Tout marquer lu</button>';
    panel.appendChild(header);

    /* Liste */
    var list = document.createElement('ul');
    list.style.cssText = 'overflow-y:auto;flex:1;list-style:none;padding:0;margin:0;';

    if (notifs.length === 0) {
      list.innerHTML = '<li style="padding:2rem;text-align:center;font-size:.82rem;color:#94A3B8">Aucune notification</li>';
    } else {
      notifs.forEach(function (n) {
        var li = document.createElement('li');
        li.style.cssText = [
          'padding:.65rem 1rem',
          'border-bottom:1px solid #F1F5F9',
          'cursor:pointer',
          'transition:background .12s',
          n.lu ? 'opacity:.6' : 'background:rgba(196,146,42,.04)'
        ].join(';');

        var dotColor = { success:'#16A34A', error:'#DC2626', warning:'#D97706', info:'#3B82F6' }[n.type] || '#3B82F6';
        li.innerHTML =
          '<div style="display:flex;align-items:flex-start;gap:.6rem">' +
            (!n.lu ? '<span style="width:8px;height:8px;border-radius:50%;background:' + dotColor + ';flex-shrink:0;margin-top:.35rem" aria-hidden="true"></span>' : '<span style="width:8px;flex-shrink:0"></span>') +
            '<div>' +
              '<div style="font-size:.8rem;font-weight:600;color:#0B1F3A;margin-bottom:.15rem">' + n.titre + '</div>' +
              '<div style="font-size:.76rem;color:#475569;line-height:1.4">' + n.message + '</div>' +
              '<div style="font-size:.68rem;color:#94A3B8;margin-top:.25rem">' + _formatDate(n.date) + '</div>' +
            '</div>' +
          '</div>';

        li.addEventListener('mouseenter', function () { li.style.background = '#F8FAFC'; });
        li.addEventListener('mouseleave', function () { li.style.background = n.lu ? '' : 'rgba(196,146,42,.04)'; });
        li.addEventListener('click', function () {
          _api('PUT', '/notifications/' + n.id + '/read');
          n.lu = true;
          li.style.opacity = '.6';
          li.style.background = '';
          _updateNotifBadge();
          if (n.lien) { panel.remove(); window.location.href = n.lien; }
        });

        list.appendChild(li);
      });
    }
    panel.appendChild(list);

    /* "Tout marquer lu" */
    header.querySelector('#notifMarkAll').addEventListener('click', function () {
      if (!session) return;
      _api('PUT', '/notifications/read-all', { userId: session.userId }).then(function () {
        panel.remove();
        showToast('Toutes les notifications ont été marquées comme lues.', 'success', 3000);
      });
    });

    document.body.appendChild(panel);

    /* Fermer en cliquant à l'extérieur */
    setTimeout(function () {
      document.addEventListener('click', function onClickOutside(e) {
        if (!panel.contains(e.target) && e.target.id !== 'notifBell') {
          panel.remove();
          document.removeEventListener('click', onClickOutside);
        }
      });
    }, 0);
  }

  /* ── Méthodes publiques : Notifications ─────────────────── */

  /**
   * Retourne les notifications de l'utilisateur courant.
   * @returns {Promise}
   */
  function getMyNotifications() {
    var session = global.JCIAuth && global.JCIAuth.getSession();
    if (!session) return Promise.resolve({ ok: true, status: 200, data: [] });
    return _api('GET', '/notifications', { userId: session.userId });
  }

  /**
   * Marque une notification comme lue.
   * @param {string} notifId
   * @returns {Promise}
   */
  function markNotifRead(notifId) {
    return _api('PUT', '/notifications/' + notifId + '/read');
  }

  /* ══════════════════════════════════════════════════════════════
     ÉTAPE 5 — UTILITAIRES & INITIALISATION
  ══════════════════════════════════════════════════════════════ */

  /* ── Formatage de date ──────────────────────────────────── */
  function _formatDate(isoString) {
    if (!isoString) return '';
    var d = new Date(isoString);
    if (isNaN(d.getTime())) return isoString;

    var now     = new Date();
    var diffMs  = now - d;
    var diffMin = Math.floor(diffMs / 60000);
    var diffH   = Math.floor(diffMin / 60);
    var diffD   = Math.floor(diffH / 24);

    if (diffMin < 1)   return 'À l\'instant';
    if (diffMin < 60)  return 'Il y a ' + diffMin + ' min';
    if (diffH   < 24)  return 'Il y a ' + diffH + ' h';
    if (diffD   === 1) return 'Hier';
    if (diffD   < 7)   return 'Il y a ' + diffD + ' jours';

    var j  = ('0' + d.getDate()).slice(-2);
    var m  = ('0' + (d.getMonth() + 1)).slice(-2);
    var yr = d.getFullYear();
    return j + '/' + m + '/' + yr;
  }

  /**
   * Formate un nombre d'heures avec virgule (ex : 18.5 → "18,5 h").
   * @param {number} h
   * @returns {string}
   */
  function formatHeures(h) {
    return String(h).replace('.', ',') + ' h';
  }

  /**
   * Retourne le libellé d'un statut de formation.
   * @param {string} statut
   * @returns {string}
   */
  function getStatutLabel(statut) {
    var labels = {
      active  : 'En cours',
      draft   : 'Brouillon',
      full    : 'Complet',
      archived: 'Archivée'
    };
    return labels[statut] || statut;
  }

  /* ── Initialisation ─────────────────────────────────────── */

  /**
   * Initialise l'application sur la page courante :
   *  1. Injecte le bouton notification dans la navbar (si connecté)
   *  2. Met à jour le badge de notifications
   *  3. Relie les boutons data-action="* aux méthodes
   */
  function _init() {
    var session = global.JCIAuth && global.JCIAuth.getSession();
    if (!session) return;

    /* Badge notification dans la navbar */
    var notifBtn = document.getElementById('notifBell');
    if (!notifBtn) {
      /* Créer le bouton et l'insérer avant le bouton hamburger */
      notifBtn = document.createElement('button');
      notifBtn.id = 'notifBell';
      notifBtn.setAttribute('type', 'button');
      notifBtn.setAttribute('aria-label', 'Notifications');
      notifBtn.style.cssText = [
        'position:relative', 'background:none', 'border:none',
        'cursor:pointer', 'padding:.35rem', 'color:rgba(255,255,255,.7)',
        'display:flex', 'align-items:center', 'margin-right:.25rem',
        'transition:color .15s'
      ].join(';');
      notifBtn.innerHTML =
        '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>' +
        '<span data-notif-badge hidden style="position:absolute;top:2px;right:2px;min-width:16px;height:16px;background:#DC2626;border-radius:50px;font-size:.58rem;font-weight:700;color:#fff;display:flex;align-items:center;justify-content:center;padding:0 3px;border:1.5px solid #0B1F3A"></span>';
      notifBtn.addEventListener('mouseenter', function () { notifBtn.style.color = '#fff'; });
      notifBtn.addEventListener('mouseleave', function () { notifBtn.style.color = 'rgba(255,255,255,.7)'; });
      notifBtn.addEventListener('click', toggleNotifPanel);

      var actions = document.querySelector('.navbar__actions');
      var hamburger = actions && actions.querySelector('.navbar__hamburger');
      if (actions && hamburger) {
        actions.insertBefore(notifBtn, hamburger);
      } else if (actions) {
        actions.prepend(notifBtn);
      }
    }

    /* Initialiser le badge */
    _updateNotifBadge();

    /* Lier data-action="enroll:frm-xxx" */
    document.querySelectorAll('[data-action]').forEach(function (el) {
      el.addEventListener('click', function () {
        var action = el.getAttribute('data-action');
        var parts  = action.split(':');
        if (parts[0] === 'enroll' && parts[1]) {
          enrollFormation(parts[1]).then(function (res) {
            showToast(res.data.message, 'success');
          }).catch(function (err) {
            showToast((err.data && err.data.message) || 'Erreur.', 'error');
          });
        }
        if (parts[0] === 'unenroll' && parts[1]) {
          unenrollFormation(parts[1]).then(function (res) {
            showToast(res.data.message, 'info');
          }).catch(function (err) {
            showToast((err.data && err.data.message) || 'Erreur.', 'error');
          });
        }
      });
    });
  }

  /* ══════════════════════════════════════════════════════════════
     EXPORT FINAL — window.JCIApp
  ══════════════════════════════════════════════════════════════ */
  global.JCIApp = {
    /* Accès direct aux données (admin / debug) */
    _db : _db,
    _api: _api,

    /* Formations */
    getFormations    : getFormations,
    enrollFormation  : enrollFormation,
    unenrollFormation: unenrollFormation,
    isEnrolled       : isEnrolled,
    getMyFormations  : getMyFormations,

    /* Certifications */
    submitCertification      : submitCertification,
    getMyCertifications      : getMyCertifications,
    getCertificationProgress : getCertificationProgress,

    /* Notifications */
    showToast          : showToast,
    toggleNotifPanel   : toggleNotifPanel,
    getMyNotifications : getMyNotifications,
    markNotifRead      : markNotifRead,

    /* Utilitaires */
    formatHeures   : formatHeures,
    getStatutLabel : getStatutLabel,
    formatDate     : _formatDate
  };

  /* ── Auto-init après le DOM ─────────────────────────────── */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', _init);
  } else {
    _init();
  }

}(window));
