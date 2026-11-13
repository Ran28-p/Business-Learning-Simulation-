/* Aksesibilitas dialog terpusat untuk semua .ds-dialog:
   semantik (role/aria-modal/aria-labelledby), Tab terkurung di dalam kartu,
   fokus dikembalikan ke pemicu saat ditutup. Kode buka/tutup tiap dialog
   tidak diubah: cukup memantau kelas "show". */
(function () {
  'use strict';
  var FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

  function focusables(dialog) {
    var card = dialog.querySelector('.ds-dialog__card') || dialog;
    return [].filter.call(card.querySelectorAll(FOCUSABLE), function (el) { return el.offsetParent !== null; });
  }

  function setup(dialog) {
    if (!dialog.hasAttribute('role')) dialog.setAttribute('role', 'dialog');
    if (!dialog.hasAttribute('aria-modal')) dialog.setAttribute('aria-modal', 'true');
    if (!dialog.hasAttribute('aria-labelledby') && !dialog.hasAttribute('aria-label')) {
      var h = dialog.querySelector('h1,h2,h3,h4');
      if (h) {
        if (!h.id) h.id = (dialog.id || 'dialog') + '-title';
        dialog.setAttribute('aria-labelledby', h.id);
      }
    }
    var opener = null;
    var wasOpen = dialog.classList.contains('show');

    dialog.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      var items = focusables(dialog);
      if (!items.length) { e.preventDefault(); return; }
      var first = items[0], last = items[items.length - 1], active = document.activeElement;
      if (e.shiftKey && (active === first || !dialog.contains(active))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (active === last || !dialog.contains(active))) { e.preventDefault(); first.focus(); }
    });

    new MutationObserver(function () {
      var open = dialog.classList.contains('show');
      if (open === wasOpen) return;
      wasOpen = open;
      if (open) {
        opener = document.activeElement;
        if (!dialog.contains(document.activeElement)) { var items = focusables(dialog); if (items[0]) items[0].focus(); }
      } else if (opener && document.contains(opener) && typeof opener.focus === 'function') {
        opener.focus();
        opener = null;
      }
    }).observe(dialog, { attributes: true, attributeFilter: ['class'] });
  }

  [].forEach.call(document.querySelectorAll('.ds-dialog'), setup);
})();
