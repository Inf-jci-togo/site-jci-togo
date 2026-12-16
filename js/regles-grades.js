/**
 * ════════════════════════════════════════════════════════════════════
 *  JCI TOGO — Institut National de Formation (INF)
 *  FICHIER : js/regles-grades.js — Règles de progression des formateurs
 * ════════════════════════════════════════════════════════════════════
 *
 *  Source : « Programme de formation et de certification des formateurs
 *  de la JCI Togo », version intégrant le 2e amendement.
 *
 *  ► CE FICHIER EST LE SEUL À MODIFIER si le Programme change
 *    (heures, conditions, plafonds). Les pages Certification, Profil et
 *    Formations lisent ces valeurs automatiquement.
 *
 *  Règles d'écriture :
 *    · ne changer que les valeurs (chiffres et textes entre apostrophes) ;
 *    · garder les virgules en fin de ligne ;
 *    · une apostrophe dans un texte s'écrit \' (ex : 'd\'une').
 * ════════════════════════════════════════════════════════════════════
 */
(function (global) {
  'use strict';

  var REGLES = {

    version : '2e amendement',

    /* Décision du DINF (16/12/2026) : à partir du grade FLα, les heures validées comme
       ASSISTANT comptent aussi (le programme écrit « en tant que formateur principal »).
       Mettre false pour revenir au texte du programme. */
    assistantCompteApresAlpha : true,

    /* Le compteur d'heures repart de zéro à chaque changement de grade */
    compteurRemisAZero : true,

    /* ── LES 5 GRADES, du premier au plus élevé ───────────────────── */
    grades : [
      {
        cle        : 'alpha',
        sigle      : 'Fα',
        nom        : 'Formateur Alpha',
        icone      : '🌱',
        formation  : 'PRESENTER, puis ALPHA CLASS',
        heures     : 0,                 /* pas d'heures : 5 présentations efficaces */
        resumeAcces: 'ALPHA CLASS',
        delaiMois  : 0,                 /* temps minimum dans le grade précédent */
        plafondJour: 4,                 /* heures validables par jour DANS ce grade */
        categories : [
          { cle: 'presentations', libelle: 'Présentations efficaces (attestées par le président d\'OL)', min: 5, unite: 'présentations' }
        ],
        exigences  : [
          'Diplôme du cours PRESENTER',
          '5 présentations efficaces attestées par le président de l\'OL',
          'Diplôme de l\'ALPHA CLASS (cours de formation des formateurs)'
        ]
      },
      {
        cle        : 'local',
        sigle      : 'FLα',
        nom        : 'Formateur Local Alpha',
        icone      : '🏅',
        formation  : 'FACILITATOR',
        heures     : 25,
        delaiMois  : 6,
        plafondJour: 4,
        categories : [
          { cle: 'assistant', libelle: 'Formateur assistant (cours libres en OL)', min: 15, plafondParFormation: 1 },
          { cle: 'principal', libelle: 'Formateur principal (formation avec guide)', min: 5, plafondParFormation: 2 },
          { cle: 'horsJci',   libelle: 'Hors cadre JCI', min: 5, plafondParFormation: 2, cadresMin: 2 }
        ],
        exigences  : [
          'Certification FACILITATOR',
          '6 mois minimum comme Formateur Alpha',
          'Visa d\'un formateur encadreur (FNα, FIJ ou FIS) sur les 5 h comme principal'
        ]
      },
      {
        cle        : 'national',
        sigle      : 'FNα',
        nom        : 'Formateur National Alpha',
        icone      : '🌍',
        formation  : 'DESIGNER',
        heures     : 30,
        delaiMois  : 6,
        plafondJour: 6,
        categories : [
          { cle: 'total',     libelle: 'Total des heures validées (principal et assistant)', min: 30 },
          { cle: 'autresOL',  libelle: 'dont dans d\'autres OL que la sienne', min: 10 },
          { cle: 'horsJci',   libelle: 'dont hors cadre JCI', min: 10, cadresMin: 3 }
        ],
        exigences  : [
          'Certification DESIGNER (conception de module)',
          '6 mois minimum comme Formateur Local Alpha',
          'Une formation encadrée par un FIJ ou un FIS, avec sa recommandation'
        ]
      },
      {
        cle        : 'fij',
        sigle      : 'FIJ',
        nom        : 'Formateur International Junior',
        icone      : '✈️',
        formation  : '7 cours JCI certifiés (dont PRESENTER, FACILITATOR, DESIGNER)',
        heures     : 30,
        delaiMois  : 6,
        plafondJour: 6,
        categories : [
          { cle: 'total',     libelle: 'Total des heures validées (principal et assistant)', min: 30 },
          { cle: 'autresOL',  libelle: 'dont dans d\'autres OL que la sienne', min: 10 },
          { cle: 'etranger',  libelle: 'dont à l\'étranger, cadre JCI', min: 10, paysMin: 2 },
          { cle: 'horsJci',   libelle: 'dont hors cadre JCI', min: 10, cadresMin: 3 }
        ],
        exigences  : [
          'Module de formation de 1 à 2 h conçu et validé par la commission',
          'Avoir animé au moins une fois PRESENTER ou FACILITATOR',
          'Avoir encadré au moins un Formateur Alpha',
          '6 mois minimum comme Formateur National Alpha'
        ]
      },
      {
        cle        : 'fis',
        sigle      : 'FIS',
        nom        : 'Formateur International Sénior',
        icone      : '🏆',
        formation  : '10 cours JCI certifiés',
        heures     : 40,
        delaiMois  : 6,
        plafondJour: 6,
        categories : [
          { cle: 'total',     libelle: 'Total des heures validées (principal et assistant)', min: 40 },
          { cle: 'etranger',  libelle: 'dont à l\'étranger, cadre JCI', min: 20, paysMin: 4 },
          { cle: 'horsJci',   libelle: 'dont hors cadre JCI', min: 10, cadresMin: 3 }
        ],
        exigences  : [
          'Module de formation d\'au moins 3 h validé par la commission',
          'Avoir encadré au moins un Formateur Local Alpha',
          'Quitus de bonne moralité de l\'AGN',
          '6 mois minimum comme Formateur International Junior'
        ]
      }
    ],

    /* ── PLAFONDS DE VALIDATION DES HEURES (point 1.6) ────────────── */
    plafonds : [
      { regle: 'Formateur Alpha, formateur assistant',            plafond: '1 h validée par formation' },
      { regle: 'Formateur Alpha, formateur principal',            plafond: '2 h validées par formation' },
      { regle: 'Hors cadre JCI (Alpha vers Local Alpha)',         plafond: '2 h validées par formation' },
      { regle: 'Formateur Alpha, en ligne comme assistant',       plafond: '1 h au total' },
      { regle: 'Formateur Alpha, en ligne comme principal',       plafond: '2 h au total' },
      { regle: 'En ligne, tous formateurs',                       plafond: '10 h au total par grade' },
      { regle: 'International en ligne (ne compte pas les pays)', plafond: '5 h au total par grade' },
      { regle: 'International dans un même pays',                 plafond: '5 h au total par grade' },
      { regle: 'Par jour, Fα et FLα',                             plafond: '4 h validées' },
      { regle: 'Par jour, FNα, FIJ et FIS',                       plafond: '6 h validées' }
    ],

    /* ── AUTRES RÈGLES ────────────────────────────────────────────── */
    cotisation : 'Cotisations statutaires à jour avant le 31 mars : les formations animées entre le 1er avril et la régularisation ne sont jamais validées.',
    inactivite : 'Moins de 3 formations animées en 18 mois : rétrogradation d\'un grade (un Formateur Alpha est retiré de la base) ; retour après le cours de recyclage INF.',
    transmission : 'Les heures sont transmises au Directeur de l\'INF à la fin de chaque trimestre.',
    numero : 'Numéro de certification : ordre / sigle du grade / année (ex : 001/FIS/22).'
  };

  /* ── Fonctions utilitaires (ne pas modifier) ───────────────────── */
  REGLES.grade = function (cle) {
    for (var i = 0; i < REGLES.grades.length; i++) if (REGLES.grades[i].cle === cle) return REGLES.grades[i];
    return null;
  };
  REGLES.index = function (cle) {
    for (var i = 0; i < REGLES.grades.length; i++) if (REGLES.grades[i].cle === cle) return i;
    return -1;
  };
  REGLES.suivant = function (cle) {
    var i = REGLES.index(cle);
    return (i >= 0 && i < REGLES.grades.length - 1) ? REGLES.grades[i + 1] : null;
  };
  /* Texte court du seuil d'un grade : « 25 h » ou le résumé d'accès */
  REGLES.seuil = function (g) {
    return g.heures ? g.heures + ' h' : (g.resumeAcces || g.formation);
  };
  REGLES.libelle = function (g) { return g.nom + ' (' + g.sigle + ')'; };

  /* ── Heures qui comptent pour le grade suivant (calcul unique, pages Profil et Certification) ──
     rapports : { role, cadre, cadre_nom, pays, en_ligne, date_formation, heures_retenues, visa }
     Applique : compteur remis à zéro au changement de grade, plafonds au total du point 1.6
     (en ligne 10 h — Fα 1 h assistant / 2 h principal —, international en ligne 5 h, 5 h par pays),
     plafonds par formation de chaque catégorie, nombre de cadres hors JCI et de pays. */
  function cle(t) { return String(t || '?').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' '); }
  REGLES.compter = function (gradeCle, gradeDepuis, rapports) {
    var next = REGLES.suivant(gradeCle), heures = {}, cadres = {}, paysN = {}, total = 0;
    var vises = (rapports || []).filter(function (x) { return x.visa === 'vise' && (!gradeDepuis || (x.date_formation || '') >= gradeDepuis); })
      .sort(function (a, b) { return (a.date_formation || '') < (b.date_formation || '') ? -1 : 1; });
    var tot = { ligne: 0, ligneRole: {}, intlLigne: 0, pays: {} };
    vises.forEach(function (x) {
      var reste = Number(x.heures_retenues) || 0;
      if (x.en_ligne) {
        if (gradeCle === 'alpha') { var capR = x.role === 'principal' ? 2 : 1; reste = Math.min(reste, Math.max(capR - (tot.ligneRole[x.role] || 0), 0)); }
        reste = Math.min(reste, Math.max(10 - tot.ligne, 0));
      }
      if (x.cadre === 'etranger') {
        if (x.en_ligne) reste = Math.min(reste, Math.max(5 - tot.intlLigne, 0));
        else { var kp = cle(x.pays); reste = Math.min(reste, Math.max(5 - (tot.pays[kp] || 0), 0)); tot.pays[kp] = (tot.pays[kp] || 0) + reste; }
      }
      if (x.en_ligne) { tot.ligne += reste; tot.ligneRole[x.role] = (tot.ligneRole[x.role] || 0) + reste; if (x.cadre === 'etranger') tot.intlLigne += reste; }
      x.h_eff = reste;
    });
    var assistantOk = gradeCle !== 'alpha' && REGLES.assistantCompteApresAlpha;
    if (next) next.categories.forEach(function (c) {
      var cap = c.plafondParFormation || Infinity, noms = {}, pays = {}, somme = 0;
      vises.forEach(function (x) {
        var h = x.h_eff, ok = false, roleOk = x.role === 'principal' || assistantOk;
        if (c.cle === 'assistant') ok = x.role === 'assistant' && x.cadre !== 'hors_jci' && x.cadre !== 'etranger';
        else if (c.cle === 'principal') ok = x.role === 'principal' && (gradeCle !== 'alpha' || x.cadre !== 'hors_jci');
        else if (c.cle === 'total') ok = roleOk;
        else if (c.cle === 'autresOL') ok = roleOk && x.cadre === 'autre_ol';
        else if (c.cle === 'etranger') { ok = roleOk && x.cadre === 'etranger'; if (ok && x.pays && !x.en_ligne && h > 0) pays[cle(x.pays)] = 1; }
        else if (c.cle === 'horsJci') { ok = (gradeCle === 'alpha' || roleOk) && x.cadre === 'hors_jci'; if (ok && h > 0) noms[cle(x.cadre_nom)] = 1; }
        if (ok) somme += Math.min(h, cap);
      });
      heures[c.cle] = Math.round(somme * 10) / 10;
      if (c.cadresMin) cadres[c.cle] = Object.keys(noms).length;
      if (c.paysMin) paysN[c.cle] = Object.keys(pays).length;
    });
    /* Total exigé : catégorie « total » si elle existe, sinon somme des catégories (Fα → FLα) */
    if (next) total = heures.total != null ? heures.total : next.categories.reduce(function (t, c) { return t + Math.min(heures[c.cle] || 0, c.min); }, 0);
    return { next: next, vises: vises, heures: heures, cadres: cadres, pays: paysN, total: Math.round(total * 10) / 10 };
  };

  /* Remplit automatiquement les éléments marqués dans les pages :
       data-regle-seuil="local"   → « 25 h »
       data-regle-nom="local"     → « Formateur Local Alpha »
       data-regle-libelle="local" → « Formateur Local Alpha (FLα) »   */
  REGLES.appliquer = function (racine) {
    racine = racine || document;
    racine.querySelectorAll('[data-regle-seuil]').forEach(function (el) {
      var g = REGLES.grade(el.getAttribute('data-regle-seuil')); if (g) el.textContent = REGLES.seuil(g);
    });
    racine.querySelectorAll('[data-regle-nom]').forEach(function (el) {
      var g = REGLES.grade(el.getAttribute('data-regle-nom')); if (g) el.textContent = g.nom;
    });
    racine.querySelectorAll('[data-regle-libelle]').forEach(function (el) {
      var g = REGLES.grade(el.getAttribute('data-regle-libelle')); if (g) el.textContent = REGLES.libelle(g);
    });
  };

  global.JCI_REGLES = REGLES;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { REGLES.appliquer(); });
  } else {
    REGLES.appliquer();
  }
}(window));
