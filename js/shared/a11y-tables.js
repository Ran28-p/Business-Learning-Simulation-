/* a11y-tables.js — semantik tabel aksesibel untuk tabel yang dirender dinamis.
 * Menambah scope pada <th> dan nama aksesibel (aria-label) pada <table> yang belum
 * punya <caption>/aria-label, memakai judul terdekat di atas tabel. Tidak mengubah
 * isi, gaya, atau data. Aman dipanggil berulang (idempoten). Fallback: bila JS mati,
 * tabel tetap tampil seperti semula. */
(function () {
  'use strict';
  var HEADING = 'h1,h2,h3,h4,h5,h6,.card-title,.section-title,.page-title';

  function nearestTitle(table) {
    var node = table;
    for (var depth = 0; node && depth < 6; depth++, node = node.parentElement) {
      var sib = node.previousElementSibling;
      for (var i = 0; sib && i < 4; i++, sib = sib.previousElementSibling) {
        var h = sib.matches && sib.matches(HEADING) ? sib : sib.querySelector && sib.querySelector(HEADING);
        if (h && h.textContent.trim()) return h.textContent.replace(/\s+/g, ' ').trim();
      }
      var own = node.parentElement && node.parentElement.querySelector(':scope > ' + HEADING.split(',').join(', :scope > '));
      if (own && own.textContent.trim()) return own.textContent.replace(/\s+/g, ' ').trim();
    }
    return '';
  }

  function enhance(root) {
    var tables = (root || document).querySelectorAll('table');
    var used = {};
    var named = document.querySelectorAll('table[aria-label]');
    for (var n = 0; n < named.length; n++) used[named[n].getAttribute('aria-label')] = 1;
    for (var t = 0; t < tables.length; t++) {
      var table = tables[t];
      var ths = table.querySelectorAll('th');
      for (var i = 0; i < ths.length; i++) {
        var th = ths[i];
        if (th.hasAttribute('scope')) continue;
        if (th.closest('thead')) th.setAttribute('scope', th.colSpan > 1 ? 'colgroup' : 'col');
        else if (th.closest('tbody,tfoot') && th.parentElement.firstElementChild === th) th.setAttribute('scope', 'row');
        else if (!table.tHead && th.parentElement === table.rows[0]) th.setAttribute('scope', 'col');
      }
      if (table.caption || table.hasAttribute('aria-label') || table.hasAttribute('aria-labelledby')) continue;
      var title = nearestTitle(table);
      // Judul yang sama dipakai >1 tabel tidak membedakan apa-apa → jangan dipakai berulang.
      if (title && !used[title]) { used[title] = 1; table.setAttribute('aria-label', title); table.setAttribute('data-a11y-named', ''); }
    }
  }

  var pending = false;
  function schedule() {
    if (pending) return;
    pending = true;
    (window.requestAnimationFrame || setTimeout)(function () { pending = false; enhance(document); });
  }

  function start() {
    enhance(document);
    if (window.MutationObserver && document.body) {
      new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
    }
  }

  window.BLSA11yTables = { enhance: enhance };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
