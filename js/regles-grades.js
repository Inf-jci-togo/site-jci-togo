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
          { cle: 'principal', libelle: 'Total comme formateur principal', min: 30 },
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
          { cle: 'principal', libelle: 'Total comme formateur principal', min: 30 },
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
          { cle: 'principal', libelle: 'Total comme formateur principal', min: 40 },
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
