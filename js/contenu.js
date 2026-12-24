/**
 * JCI TOGO — INF · js/contenu.js
 * Textes et chiffres de la page À propos modifiables depuis l'administration
 * (Contenu du site → Page À propos, niveau 4 et plus). Table public.contenu_site.
 *
 *  data-contenu="cle"                         → texte simple
 *  data-contenu="cle" data-format="paragraphes" → paragraphes (ligne vide = nouveau paragraphe, **gras**)
 *  data-contenu="cle" data-format="lignes"      → une ligne par phrase
 *  data-contenu="cle" data-format="valeurs"     → cartes de valeurs (une par ligne)
 *  data-contenu="apropos.dates" data-format="dates" → chronologie (JSON)
 * Si la base est injoignable, le texte écrit dans la page reste affiché.
 */
(function (global) {
  'use strict';
  var GROUPES = [
 {
  "titre": "Chiffres clés · JCI Togo",
  "champs": [
   {
    "cle": "togo.annee",
    "libelle": "Année de création de la JCI Togo",
    "type": "court",
    "defaut": "1987"
   },
   {
    "cle": "togo.nb_ol",
    "libelle": "Nombre d'Organisations Locales",
    "type": "court",
    "defaut": "13"
   },
   {
    "cle": "togo.membres",
    "libelle": "Membres actifs",
    "type": "court",
    "defaut": "500+"
   },
   {
    "cle": "togo.projets",
    "libelle": "Projets réalisés",
    "type": "court",
    "defaut": "120+"
   }
  ]
 },
 {
  "titre": "Chiffres clés · INF",
  "champs": [
   {
    "cle": "inf.formateurs",
    "libelle": "Formateurs certifiés",
    "type": "court",
    "defaut": "47"
   },
   {
    "cle": "inf.membres_formes",
    "libelle": "Membres formés",
    "type": "court",
    "defaut": "3 500+"
   },
   {
    "cle": "inf.sessions",
    "libelle": "Sessions de formation par an",
    "type": "court",
    "defaut": "500+"
   },
   {
    "cle": "inf.satisfaction",
    "libelle": "Satisfaction moyenne",
    "type": "court",
    "defaut": "4,6/5"
   }
  ]
 },
 {
  "titre": "Chiffres clés · JCI Internationale",
  "champs": [
   {
    "cle": "jci.pays",
    "libelle": "Pays et territoires",
    "type": "court",
    "defaut": "188"
   },
   {
    "cle": "jci.membres",
    "libelle": "Membres actifs",
    "type": "court",
    "defaut": "200k"
   },
   {
    "cle": "jci.ol",
    "libelle": "Organisations locales",
    "type": "court",
    "defaut": "5 000+"
   },
   {
    "cle": "jci.ans",
    "libelle": "Ans d'histoire",
    "type": "court",
    "defaut": "110"
   }
  ]
 },
 {
  "titre": "JCI Internationale",
  "champs": [
   {
    "cle": "jci.intro",
    "libelle": "Présentation (introduction)",
    "type": "paragraphes",
    "defaut": "Fondée en 1915 à Kansas City (Missouri, États-Unis) par Henry Giessenbier Jr, la Junior Chamber International (JCI) est une organisation mondiale dédiée au développement du leadership chez les jeunes adultes de 18 à 40 ans."
   },
   {
    "cle": "jci.presentation",
    "libelle": "Présence dans le monde",
    "type": "paragraphes",
    "defaut": "Avec une présence dans **188 pays et territoires** et plus de **200 000 membres actifs** à travers le monde, JCI est l'une des plus grandes organisations de jeunesse au monde."
   },
   {
    "cle": "jci.vision",
    "libelle": "Vision",
    "type": "long",
    "defaut": "Être le principal réseau mondial de jeunes leaders."
   },
   {
    "cle": "jci.mission",
    "libelle": "Mission",
    "type": "long",
    "defaut": "Offrir aux jeunes des opportunités de développement du leadership en leur donnant la capacité de créer des changements positifs."
   },
   {
    "cle": "jci.engagement",
    "libelle": "Texte sur l'esprit de la JCI",
    "type": "paragraphes",
    "defaut": "JCI croit que la paix et l'épanouissement de l'humanité peuvent être atteints lorsque les membres de la jeunesse du monde s'unissent dans un esprit de fraternité pour développer le leadership, cultiver l'amitié, promouvoir la citoyenneté et encourager la croissance personnelle."
   },
   {
    "cle": "jci.credo",
    "libelle": "Credo (une phrase par ligne, après « Nous croyons : »)",
    "type": "lignes",
    "defaut": "Que la foi en Dieu donne à la vie son véritable sens ;\nQue la fraternité humaine transcende la souveraineté des nations ;\nQue la liberté des individus et de l'entreprise assure mieux la justice économique ;\nQue l'autorité doit s'appuyer sur la loi et non sur l'arbitraire ;\nQue la personne humaine est la plus précieuse des richesses ;\nEt que servir l'humanité constitue l'œuvre la plus noble d'une vie."
   },
   {
    "cle": "jci.valeurs",
    "libelle": "Valeurs (une par ligne)",
    "type": "lignes",
    "defaut": "La foi\nLa fraternité\nLa libre entreprise\nLa justice\nLa personne humaine\nLe service"
   }
  ]
 },
 {
  "titre": "JCI Togo",
  "champs": [
   {
    "cle": "togo.presentation",
    "libelle": "Présentation",
    "type": "paragraphes",
    "defaut": "La JCI Togo a été créée en 1987 et compte aujourd'hui 13 Organisations Locales. Depuis lors, elle n'a cessé de croître pour devenir un acteur incontournable du développement du leadership des jeunes au Togo."
   },
   {
    "cle": "togo.histoire",
    "libelle": "Notre histoire au Togo",
    "type": "paragraphes",
    "defaut": "Fondée à Lomé à l'initiative de jeunes entrepreneurs togolais visionnaires, la JCI Togo a rapidement essaimé dans les principales villes du pays. Aujourd'hui forte de **13 Organisations Locales** réparties sur l'ensemble du territoire national, elle compte plus de **500 membres actifs**.\n\nChaque Organisation Locale mène des projets à fort impact dans sa région : accès à l'eau potable, entrepreneuriat des jeunes, formation professionnelle, sensibilisation civique et soutien aux communautés vulnérables.\n\nJCI Togo est membre affilié de JCI Africa et participe chaque année au Congrès Mondial de la JCI, qui réunit des délégations de 188 nations."
   }
  ]
 },
 {
  "titre": "Institut National de Formation",
  "champs": [
   {
    "cle": "inf.presentation",
    "libelle": "Présentation",
    "type": "paragraphes",
    "defaut": "L'Institut National de Formation (INF) est le bras pédagogique de la JCI Togo. Il conçoit, coordonne et évalue toutes les activités de formation organisées au sein du mouvement."
   },
   {
    "cle": "inf.texte",
    "libelle": "Texte complémentaire",
    "type": "paragraphes",
    "defaut": "L'INF certifie les formateurs JCI Togo à travers un système de grades progressifs, supervise la qualité des formations dispensées dans les 13 Organisations Locales et développe les ressources pédagogiques de l'organisation.\n\nFort aujourd'hui de **47 formateurs certifiés**, l'INF organise plus de **500 sessions de formation par année** à travers le Togo."
   }
  ]
 }
];
  var DATES = [
 {
  "icone": "🌐",
  "annee": "1915",
  "titre": "Fondation de la JCI mondiale",
  "texte": "Henry Giessenbier Jr fonde la Junior Citizens à Kansas City, Missouri. L'organisation promeut l'engagement civique des jeunes adultes."
 },
 {
  "icone": "📜",
  "annee": "1944",
  "titre": "Charte internationale adoptée",
  "texte": "Lors du Congrès de Mexico, la Charte de la JCI est formellement adoptée. Elle pose les bases de l'organisation mondiale que nous connaissons aujourd'hui."
 },
 {
  "icone": "🇹🇬",
  "annee": "1987",
  "titre": "Création de la JCI Togo",
  "texte": "La JCI Togo est créée et rejoint le réseau mondial de la Junior Chamber International."
 },
 {
  "icone": "🎯",
  "annee": "2010",
  "titre": "Adhésion à JCI University",
  "texte": "JCI Togo intègre la plateforme d'apprentissage en ligne de la JCI Internationale, ouvrant l'accès à des centaines de modules de formation digitaux."
 },
 {
  "icone": "🔄",
  "annee": "2018",
  "titre": "Refonte du Programme de Certification",
  "texte": "Le système de grades est modernisé et aligné sur les standards JCI Internationale. Les grades de formateur, du Formateur Alpha au Formateur International Sénior, sont définis."
 },
 {
  "icone": "📍",
  "annee": "2023",
  "titre": "Premier amendement du Programme de certification",
  "texte": "Adopté à Kara le 28 octobre 2023, il précise les conditions d'accès aux grades de formateur de la JCI Togo."
 },
 {
  "icone": "🚀",
  "annee": "2027",
  "titre": "Lancement de la plateforme numérique INF",
  "texte": "La présente plateforme web est mise en ligne, permettant aux formateurs de gérer leur profil, leurs formations et leur certification entièrement en ligne."
 }
];
  /* Page d'accueil : textes et photos (Administration → Contenu du site → Page d'accueil) */
  var ACCUEIL = [
 {
  "cle": "accueil.theme",
  "libelle": "Thème du mandat (carte sur la photo)",
  "type": "court",
  "defaut": "Guider par nos valeurs",
  "max": 60
 },
 {
  "cle": "accueil.directeur",
  "libelle": "Nom du Directeur de l'INF (carte de l'espace INF)",
  "type": "court",
  "defaut": "Kokou Jean-Pierre AGONGLOVI",
  "max": 80
 },
 {
  "cle": "accueil.titre",
  "libelle": "Titre sur la photo (mettez entre *étoiles* le mot en italique)",
  "type": "court",
  "defaut": "Des jeunes citoyens *actifs* au service du Togo",
  "max": 90
 },
 {
  "cle": "accueil.phrase",
  "libelle": "Phrase sous le titre",
  "type": "long",
  "defaut": "La JCI Togo offre aux jeunes de 18 à 40 ans des opportunités de développer leur leadership et de créer des changements positifs.",
  "max": 300
 },
 {
  "cle": "accueil.citation",
  "libelle": "Citation du Président (sans guillemets)",
  "type": "long",
  "defaut": "Un leader ne se mesure pas seulement à ce qu'il accomplit, mais aux valeurs qui guident chacun de ses choix.",
  "max": 400
 },
 {
  "cle": "accueil.president",
  "libelle": "Nom du Président",
  "type": "court",
  "defaut": "Hodabalo AKATITO",
  "max": 80
 },
 {
  "cle": "accueil.fonction",
  "libelle": "Fonction",
  "type": "court",
  "defaut": "Président National 2027",
  "max": 80
 },
 {
  "cle": "accueil.mot",
  "libelle": "Mot du Président (texte complet, une ligne vide entre deux paragraphes)",
  "type": "paragraphes",
  "defaut": "Chers membres, formateurs et partenaires, c'est avec fierté que je vous accueille sur la plateforme de l'Institut National de Formation de la Jeune Chambre Internationale Togo, en ce début de mandat 2027.\n\nNotre thème, « Guider par nos valeurs », nous rappelle que la foi, la fraternité, le service à l'humanité et le respect de la personne ne sont pas que des mots de notre Credo : ils doivent orienter notre manière de diriger, de former et de servir nos communautés.\n\nL'INF, sous la direction de Kokou Jean-Pierre AGONGLOVI, en est le premier relais. Avec nos 148 formateurs actifs répartis dans les 13 Organisations Locales, nous voulons offrir à chaque membre un parcours de formation exigeant, accessible et fidèle à ces valeurs.",
  "max": 8000
 }
];
  var DEFAUTS = {}; ACCUEIL.forEach(function (c) { DEFAUTS[c.cle] = c.defaut; }); GROUPES.forEach(function (g) { g.champs.forEach(function (c) { DEFAUTS[c.cle] = c.defaut; }); });
  DEFAUTS['apropos.dates'] = JSON.stringify(DATES);

  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function gras(t) { return esc(t).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>'); }

  function rendre(el, v) {
    var f = el.getAttribute('data-format');
    if (f === 'paragraphes') {
      var modele = el.querySelector('p'), cls = modele ? modele.className : '', st = modele ? modele.getAttribute('style') || '' : '';
      var ps = String(v).split(/\n\s*\n/).map(function (x) { return x.trim(); }).filter(Boolean);
      el.innerHTML = ps.map(function (x, i) {
        var s2 = st; if (ps.length > 1 && i < ps.length - 1 && /margin:0(;|$)/.test(st)) s2 = st.replace(/margin:0(;|$)/, 'margin:0 0 1rem$1');
        return '<p' + (cls ? ' class="' + esc(cls) + '"' : '') + (s2 ? ' style="' + esc(s2) + '"' : '') + '>' + gras(x).replace(/\n/g, '<br>') + '</p>';
      }).join('');
    } else if (f === 'titre') {
      el.innerHTML = esc(v).replace(/\*([^*]+)\*/g, '<em>$1</em>');
    } else if (f === 'image') {
      if (/^https:\/\//.test(v)) { el.src = v; el.hidden = false; }
    } else if (f === 'lignes') {
      el.innerHTML = String(v).split('\n').map(function (x) { return gras(x.trim()); }).filter(Boolean).join('<br>');
    } else if (f === 'valeurs') {
      el.innerHTML = String(v).split('\n').map(function (x) { return x.trim(); }).filter(Boolean).map(function (x) {
        return '<div style="background:var(--cream);border-radius:10px;padding:.75rem .85rem;border-left:3px solid var(--gold);font-weight:700;color:var(--navy);font-size:.88rem">' + iconeValeur(x) + esc(x) + '</div>';
      }).join('');
    } else if (f === 'dates') {
      var l; try { l = JSON.parse(v); } catch (e) { return; }
      if (!Array.isArray(l)) return;
      l = l.slice().sort(function (a, b) { return String(a.annee).localeCompare(String(b.annee), 'fr', { numeric: true }); });
      el.innerHTML = l.map(function (d, i) {
        return '<div class="tl-item" role="listitem"><div class="tl-dot' + (i % 2 ? ' tl-dot--navy' : ' tl-dot--gold') + '" aria-label="' + esc(d.annee) + '">' + esc(d.icone || '•') + '</div>' +
          '<div class="tl-year">' + esc(d.annee) + '</div><div class="tl-title">' + esc(d.titre) + '</div><div class="tl-desc">' + esc(d.texte) + '</div></div>';
      }).join('');
    } else {
      el.textContent = v;
    }
  }

  function iconeValeur(x) {
    var l = [['foi', 'pray'], ['fraternit', 'heart-handshake'], ['entreprise', 'briefcase'], ['justice', 'scale'], ['personne', 'user'], ['service', 'world'], ['', 'star']];
    if (/[\u2600-\u27BF\uD83C-\uD83E]/.test(x)) return '';
    var n = l.filter(function (k) { return x.toLowerCase().indexOf(k[0]) >= 0; })[0][1];
    return '<i class="ic ic-' + n + ' valeur-ic" aria-hidden="true"></i> ';
  }
  /* Réseaux sociaux de l'organisation : [clé, nom, icône, exemple] */
  var RESEAUX = [
    ['contact.facebook', 'Facebook', 'brand-facebook', 'https://www.facebook.com/…'],
    ['contact.instagram', 'Instagram', 'brand-instagram', 'https://www.instagram.com/…'],
    ['contact.linkedin', 'LinkedIn', 'brand-linkedin', 'https://www.linkedin.com/company/…'],
    ['contact.whatsapp', 'WhatsApp', 'brand-whatsapp', 'https://wa.me/228… ou lien de la chaîne'],
    ['contact.youtube', 'YouTube', 'brand-youtube', 'https://www.youtube.com/@…'],
    ['contact.tiktok', 'TikTok', 'brand-tiktok', 'https://www.tiktok.com/@…'],
    ['contact.x', 'X', 'brand-x', 'https://x.com/…']
  ];
  function reseaux(V) {
    var z = document.getElementById('reseaux'); if (!z) return;
    var l = RESEAUX.filter(function (r) { return /^https:\/\//.test(V[r[0]] || ''); });
    z.hidden = !l.length;
    z.querySelector('ul').innerHTML = l.map(function (r) { return '<li><a href="' + esc(V[r[0]]) + '" target="_blank" rel="noopener"><i class="ic ic-' + r[2] + '" aria-hidden="true"></i>' + r[1] + '</a></li>'; }).join('');
  }
  function appliquer(rows) {
    var V = {}; (rows || []).forEach(function (r) { V[r.cle] = r.valeur; });
    reseaux(V);
    document.querySelectorAll('[data-contenu]').forEach(function (el) {
      var k = el.getAttribute('data-contenu');
      if (V[k] !== undefined && V[k] !== null && String(V[k]).trim() !== '') rendre(el, V[k]);
    });
    document.querySelectorAll('[data-initiales]').forEach(function (el) {
      var k = el.getAttribute('data-initiales'), m = String(V[k] || DEFAUTS[k] || '').trim().split(/\s+/);
      if (m[0]) el.textContent = ((m.length > 1 ? m[m.length - 1].charAt(0) : '') + m[0].charAt(0)).toUpperCase();
    });
  }

  global.JCI_CONTENU = { ACCUEIL: ACCUEIL, GROUPES: GROUPES, DATES: DATES, DEFAUTS: DEFAUTS, RESEAUX: RESEAUX };

  if (document.querySelector('[data-contenu], #reseaux')) {
    var essai = 0;
    (function charger() {
      var c = global.JCIAuth && global.JCIAuth.client && global.JCIAuth.client();
      if (!c) { if (++essai < 20) setTimeout(charger, 150); return; }
      c.from('contenu_site').select('cle, valeur').then(function (r) { if (!r.error) appliquer(r.data); });
    })();
  }
})(window);
