/* Game Hub — cegah kedip skin: pasang data-skin dari localStorage ("gh_skin") sebelum halaman digambar.
   Sengaja kecil dan sinkron di <head>. Tombol & sinkron antar tab ada di skin.js. */
(function () {
  'use strict';
  var v = null;
  try { v = localStorage.getItem('gh_skin'); } catch (_) { /* penyimpanan diblokir */ }
  document.documentElement.setAttribute('data-skin', v === 'batik' ? 'batik' : 'space');
})();
