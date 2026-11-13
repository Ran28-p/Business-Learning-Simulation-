/* Scroll reveal terpusat: satu IntersectionObserver untuk semua [data-reveal]. */
(function () {
  'use strict';
  var els = document.querySelectorAll('[data-reveal]');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!els.length || reduce || !('IntersectionObserver' in window)) return; // konten tetap tampil
  var root = document.documentElement;
  root.classList.add('ds-reveal');
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px' });
  els.forEach(function (el, i) { el.style.setProperty('--ds-i', i % 4); io.observe(el); });
})();
