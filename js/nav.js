/* JCI TOGO : menu, page active, année du pied de page, apparitions au défilement */
(function () {
  'use strict';

  /* ── 1. NAVBAR ─────────────────────────────────────────────── */
  var navbar = document.getElementById('navbar');
  var toggle = document.getElementById('navToggle');
  var drawer = document.getElementById('navDrawer');

  function onScroll() { navbar.classList.toggle('navbar--scrolled', window.scrollY > 8); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  function openDrawer() {
    toggle.setAttribute('aria-expanded', 'true');
    toggle.classList.add('is-open');
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    document.body.classList.add('nav-open');
    var fl = drawer.querySelector('.navbar__drawer-link');
    if (fl) fl.focus();
  }
  function closeDrawer() {
    toggle.setAttribute('aria-expanded', 'false');
    toggle.classList.remove('is-open');
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('nav-open');
  }
  toggle.addEventListener('click', function() {
    toggle.getAttribute('aria-expanded') === 'true' ? closeDrawer() : openDrawer();
  });
  drawer.querySelectorAll('.navbar__drawer-link, .navbar__drawer-cta').forEach(function(l) {
    l.addEventListener('click', closeDrawer);
  });
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape' && drawer.classList.contains('is-open')) { closeDrawer(); toggle.focus(); }
  });

  /* Page active */
  var page = (location.pathname.split('/').pop() || 'index.html').replace('.html','') || 'index';
  page = { organisation: 'ol', evenement: 'evenements' }[page] || page;
  document.querySelectorAll('[data-page]').forEach(function(el) {
    if (el.dataset.page === page) { el.classList.add('is-active'); el.setAttribute('aria-current','page'); }
  });


  /* ── 2. COPYRIGHT ANNÉE ────────────────────────────────────── */
  var yearEl = document.getElementById('footerYear');
  if (yearEl) yearEl.textContent = new Date().getFullYear();


  /* ── 4. ANIMATIONS FADE-UP AU SCROLL ─────────────────────── */
  if ('IntersectionObserver' in window) {
    var scrollObserver = new IntersectionObserver(function(entries, obs) {
      entries.forEach(function(entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    }, {
      threshold : 0.12,
      rootMargin: '0px 0px -60px 0px'
    });

    document.querySelectorAll('.fade-up, .fade-in, .scale-up').forEach(function(el) {
      scrollObserver.observe(el);
    });

    /* Expose pour les modules futurs (app.js) */
    window.__scrollObserver = scrollObserver;

  } else {
    /* Fallback : affiche tout immédiatement */
    document.querySelectorAll('.fade-up, .fade-in, .scale-up').forEach(function(el) {
      el.classList.add('is-visible');
    });
  }

}());
