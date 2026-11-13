/* Navigasi bagian portal: tinggi header → --hub-header-h, penanda bagian aktif. */
(function () {
  'use strict';
  var header = document.querySelector('.hub-header');
  var links = [].slice.call(document.querySelectorAll('.hub-nav a'));
  if (!header || !links.length) return;
  if ('ResizeObserver' in window) {
    new ResizeObserver(function () {
      document.documentElement.style.setProperty('--hub-header-h', header.offsetHeight + 'px');
    }).observe(header);
  }
  if (!('IntersectionObserver' in window)) return;
  var byId = {};
  links.forEach(function (a) { byId[a.getAttribute('href').slice(1)] = a; });
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      links.forEach(function (a) { a.removeAttribute('aria-current'); });
      byId[e.target.id].setAttribute('aria-current', 'location');
    });
  }, { rootMargin: '-20% 0px -70% 0px' });
  Object.keys(byId).forEach(function (id) { var el = document.getElementById(id); if (el) io.observe(el); });
})();
