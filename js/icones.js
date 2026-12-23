/* Icônes Tabler à la place des émoticônes, y compris dans les textes ajoutés par la suite. Voir css/icones.css */
(function () {
  'use strict';
  var M = {"🌍": "world", "🌐": "world", "🇹🇬": "flag", "🎓": "school", "🏛": "building-bank", "📅": "calendar-event", "✋": "user-plus", "👥": "users", "🏢": "building-community", "🙏": "pray", "🤝": "heart-handshake", "💼": "briefcase", "⚖": "scale", "👤": "user", "🏙": "buildings", "🏆": "trophy", "📐": "ruler-2", "📊": "chart-bar", "🔗": "link", "📚": "books", "📋": "clipboard-list", "⭐": "star", "📜": "certificate", "🎯": "target-arrow", "🔄": "refresh", "📍": "map-pin", "🚀": "rocket", "✉": "mail", "📧": "mail", "📩": "mail", "🕐": "clock", "🌱": "seedling", "📄": "file-text", "✍": "writing-sign", "🧩": "puzzle", "🏅": "medal", "✈": "plane", "🔒": "lock", "✓": "check", "✕": "x", "✗": "x", "⬇": "download", "📥": "download", "📤": "send", "👑": "crown", "🥇": "medal", "🥈": "medal", "🥉": "medal", "⛔": "ban", "✅": "circle-check", "⏳": "hourglass", "📝": "notes", "🎖": "award", "🧭": "compass", "🎤": "microphone", "🧠": "brain", "📦": "file-zip", "📁": "folder", "▶": "player-play", "★": "star"};
  var R = new RegExp('(' + Object.keys(M).join('|') + ')\\uFE0F?', 'g');
  var SAUF = 'script,style,textarea,title,noscript,[contenteditable]';
  function texte(n) {
    var p = n.parentNode, v = n.nodeValue;
    R.lastIndex = 0;
    if (!p || !v || !R.test(v) || (p.closest && p.closest(SAUF))) return;
    if (p.nodeName === 'OPTION') { n.nodeValue = v.replace(R, '').trim(); return; }
    var f = document.createDocumentFragment(), d = 0;
    v.replace(R, function (m, c, i) {
      if (i > d) f.appendChild(document.createTextNode(v.slice(d, i)));
      var e = document.createElement('i');
      e.className = 'ic ic-' + M[c]; e.setAttribute('aria-hidden', 'true');
      f.appendChild(e); d = i + m.length;
      return m;
    });
    if (d < v.length) f.appendChild(document.createTextNode(v.slice(d)));
    p.replaceChild(f, n);
  }
  function visiter(n) {
    if (n.nodeType === 3) { texte(n); return; }
    if (n.nodeType !== 1) return;
    var w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT), l = [];
    while (w.nextNode()) l.push(w.currentNode);
    l.forEach(texte);
  }
  new MutationObserver(function (ms) {
    ms.forEach(function (m) {
      if (m.type === 'characterData') { texte(m.target); return; }
      m.addedNodes.forEach(visiter);
    });
  }).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  if (document.body) visiter(document.body);
})();
