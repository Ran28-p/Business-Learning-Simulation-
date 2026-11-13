/* table-scroll.js — bungkus <table> lebar dalam wadah gulir horizontal yang bisa diakses keyboard.
 * Hanya membungkus tabel yang induknya BELUM scroll-container. Node tabel dipindah (bukan dibuat ulang),
 * jadi referensi/ID yang dipakai skrip lain tetap valid. Tabel yang muncul belakangan (render dinamis) ikut dibungkus.
 * Opsi lewat atribut pada <body>/<html>:  data-table-min="560"  (min-width tabel dalam px, bawaan 520).
 * Tidak mengubah isi/semantik tabel. Cetak (print): wadah tidak menggulir. */
(function () {
  'use strict';
  var minW = parseInt((document.documentElement.getAttribute('data-table-min') || '520'), 10) || 520;
  var styled = false;
  function style() {
    if (styled) return; styled = true;
    var s = document.createElement('style'); s.setAttribute('data-bls-table-scroll', '');
    s.textContent = '.bls-table-scroll{max-width:100%;overflow-x:auto;-webkit-overflow-scrolling:touch}' +
      '.bls-table-scroll:focus-visible{outline:2px solid var(--ds-primary,#172a66);outline-offset:2px}' +
      '.bls-table-scroll>table{min-width:' + minW + 'px}' +
      '@media print{.bls-table-scroll{overflow:visible}.bls-table-scroll>table{min-width:0}}';
    document.head.appendChild(s);
  }
  function title(table) {
    if (table.getAttribute('aria-label')) return table.getAttribute('aria-label');
    var cap = table.querySelector('caption'); if (cap && cap.textContent.trim()) return cap.textContent.trim();
    for (var n = table, d = 0; n && d < 4; n = n.parentElement, d++) {
      for (var p = n.previousElementSibling, i = 0; p && i < 3; p = p.previousElementSibling, i++) {
        if (/^H[1-6]$/.test(p.tagName) && p.textContent.trim()) return p.textContent.replace(/\s+/g, ' ').trim();
      }
    }
    return 'Tabel';
  }
  function isScroller(el) {
    if (!el || el === document.body) return false;
    var ox = window.getComputedStyle(el).overflowX;
    return ox === 'auto' || ox === 'scroll';
  }
  function wrap(root) {
    var tables = (root || document).querySelectorAll('table');
    for (var i = 0; i < tables.length; i++) {
      var t = tables[i], p = t.parentElement;
      if (!p || p.classList.contains('bls-table-scroll') || isScroller(p) || t.closest('[data-no-table-scroll]')) continue;
      style();
      var w = document.createElement('div');
      w.className = 'bls-table-scroll'; w.setAttribute('role', 'region'); w.setAttribute('tabindex', '0');
      w.setAttribute('aria-label', title(t) + ' (dapat digulir)');
      p.insertBefore(w, t); w.appendChild(t);
    }
  }
  var pending = false;
  function schedule() { if (pending) return; pending = true; (window.requestAnimationFrame || setTimeout)(function () { pending = false; wrap(document); }); }
  function start() { wrap(document); if (window.MutationObserver && document.body) new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true }); }
  window.BLSTableScroll = { wrap: wrap };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
