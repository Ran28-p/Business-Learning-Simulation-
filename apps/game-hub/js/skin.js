/* Game Hub — pemilih skin (Luar Angkasa / Batik): tombol, penyimpanan, dan sinkron antar tab.
   data-skin awal dipasang oleh theme-bootstrap.js (sinkron di <head>); berkas ini dimuat dengan defer.
   Pilihan disimpan di localStorage kunci "gh_skin"; tidak ada data yang dikirim ke mana pun. */
(function () {
  'use strict';
  var KEY = 'gh_skin';
  var SKINS = ['space', 'batik'];
  var html = document.documentElement;

  function valid(v) { return SKINS.indexOf(v) >= 0 ? v : null; }
  function apply(skin) {
    html.setAttribute('data-skin', skin);
    var btns = document.querySelectorAll('[data-skin-btn]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].setAttribute('aria-checked', btns[i].getAttribute('data-skin-btn') === skin ? 'true' : 'false');
    }
  }

  apply(valid(html.getAttribute('data-skin')) || 'space');

  var group = document.querySelector('[data-skin-group]');
  if (group) {
    group.addEventListener('click', function (e) {
      var btn = e.target.closest && e.target.closest('[data-skin-btn]');
      var skin = btn && valid(btn.getAttribute('data-skin-btn'));
      if (!skin) return;
      apply(skin);
      try { localStorage.setItem(KEY, skin); } catch (_) { /* penyimpanan diblokir: skin tetap berlaku di halaman ini */ }
    });
  }

  window.addEventListener('storage', function (e) {
    if (e.key === KEY && valid(e.newValue)) apply(e.newValue);
  });
})();
