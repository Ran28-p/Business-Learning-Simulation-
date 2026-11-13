/* bls-dialog.js — pengganti confirm()/alert() bawaan browser + toast, aksesibel.
 *   BLSDialog.confirm(pesan, {title, okText, cancelText, danger}) -> Promise<boolean>
 *   BLSDialog.alert(pesan, {title, okText})                       -> Promise<void>
 *   BLSDialog.toast(pesan, {type:'info'|'success'|'error', duration}) -> void
 * Semantik: role=dialog/alertdialog, aria-modal, aria-labelledby/-describedby, Tab terkurung,
 * Escape = batal, fokus kembali ke pemicu. Teks dipasang via textContent (aman dari XSS);
 * baris baru ("\n") dipertahankan. Gaya mandiri, memakai token --ds-* bila ada (fallback bawaan),
 * jadi bekerja di halaman tanpa design-system.css. Animasi hanya opacity, mati di reduced-motion.
 * Tidak menyentuh data/progres/state aplikasi. */
(function () {
  'use strict';
  if (window.BLSDialog) return;
  var FOCUSABLE = 'button:not([disabled]),[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
  var seq = 0, styled = false, toastHost = null;

  function injectStyle() {
    if (styled) return; styled = true;
    var s = document.createElement('style');
    s.setAttribute('data-bls-dialog', '');
    s.textContent =
      '.bls-dlg{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:16px;font-family:var(--ds-font,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif);animation:bls-dlg-in 140ms ease-out both}' +
      '.bls-dlg__bd{position:absolute;inset:0;background:rgba(5,11,31,.6)}' +
      '.bls-dlg__card{position:relative;width:min(440px,100%);max-height:calc(100vh - 32px);overflow:auto;background:var(--ds-surface,#fdfcf9);color:var(--ds-text,#0b1432);border:1px solid var(--ds-border,#e2dccb);border-radius:var(--ds-r-lg,12px);box-shadow:var(--ds-shadow-3,0 12px 32px rgba(10,19,48,.18));padding:20px}' +
      '.bls-dlg__title{margin:0 0 8px;font-size:1.0625rem;font-weight:700;line-height:1.3}' +
      '.bls-dlg__msg{margin:0 0 18px;font-size:.9375rem;line-height:1.55;white-space:pre-line;overflow-wrap:anywhere;color:var(--ds-text,#0b1432)}' +
      '.bls-dlg__act{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}' +
      '.bls-dlg__btn{min-height:44px;min-width:88px;padding:0 16px;border-radius:var(--ds-r-md,8px);border:1px solid var(--ds-border-strong,#c9c1aa);background:var(--ds-surface-2,#f1ede3);color:var(--ds-text,#0b1432);font:inherit;font-weight:600;cursor:pointer}' +
      '.bls-dlg__btn--ok{background:var(--ds-primary,#172a66);border-color:var(--ds-primary,#172a66);color:var(--ds-on-primary,#fdfcf9)}' +
      '.bls-dlg__btn--danger{background:var(--ds-danger,#b91c1c);border-color:var(--ds-danger,#b91c1c);color:#fff}' +
      '.bls-dlg__btn:focus-visible{outline:none;box-shadow:var(--ds-focus,0 0 0 3px rgba(201,150,43,.45))}' +
      '.bls-toasts{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:2147483001;display:flex;flex-direction:column;gap:8px;align-items:center;width:min(480px,calc(100vw - 24px));pointer-events:none}' +
      '.bls-toast{pointer-events:auto;width:100%;box-sizing:border-box;padding:12px 14px;border-radius:var(--ds-r-md,8px);background:var(--ds-navy-900,#0a1330);color:#fdfcf9;font:.875rem/1.45 var(--ds-font,system-ui,sans-serif);box-shadow:var(--ds-shadow-3,0 12px 32px rgba(10,19,48,.18));border-left:4px solid var(--ds-gold,#c9962b);white-space:pre-line;overflow-wrap:anywhere;animation:bls-dlg-in 140ms ease-out both}' +
      '.bls-toast--success{border-left-color:var(--ds-success,#15803d)}.bls-toast--error{border-left-color:var(--ds-danger,#b91c1c)}' +
      '@keyframes bls-dlg-in{from{opacity:0}to{opacity:1}}' +
      '@media (prefers-reduced-motion:reduce){.bls-dlg,.bls-toast{animation:none}}';
    document.head.appendChild(s);
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function open(message, opts, isConfirm) {
    opts = opts || {};
    // Tanpa DOM siap: jatuh ke dialog bawaan agar perilaku lama tetap aman.
    if (!document.body) {
      var r = isConfirm ? window.confirm(String(message)) : (window.alert(String(message)), undefined);
      return Promise.resolve(r);
    }
    injectStyle();
    return new Promise(function (resolve) {
      var id = 'bls-dlg-' + (++seq);
      var opener = document.activeElement;
      var root = el('div', 'bls-dlg');
      root.setAttribute('role', isConfirm ? 'dialog' : 'alertdialog');
      root.setAttribute('aria-modal', 'true');
      var card = el('div', 'bls-dlg__card');
      var title = el('h2', 'bls-dlg__title', opts.title || (isConfirm ? 'Konfirmasi' : 'Pemberitahuan'));
      title.id = id + '-t';
      var msg = el('p', 'bls-dlg__msg', String(message == null ? '' : message));
      msg.id = id + '-m';
      root.setAttribute('aria-labelledby', title.id);
      root.setAttribute('aria-describedby', msg.id);
      var act = el('div', 'bls-dlg__act');
      var cancel = null;
      var ok = el('button', 'bls-dlg__btn ' + (opts.danger ? 'bls-dlg__btn--danger' : 'bls-dlg__btn--ok'), opts.okText || (isConfirm ? 'Lanjutkan' : 'OK'));
      ok.type = 'button';
      if (isConfirm) {
        cancel = el('button', 'bls-dlg__btn', opts.cancelText || 'Batal');
        cancel.type = 'button';
        act.appendChild(cancel);
      }
      act.appendChild(ok);
      card.appendChild(title); card.appendChild(msg); card.appendChild(act);
      root.appendChild(el('div', 'bls-dlg__bd')); root.appendChild(card);

      var done = false;
      function close(val) {
        if (done) return; done = true;
        document.removeEventListener('keydown', onKey, true);
        if (root.parentNode) root.parentNode.removeChild(root);
        if (opener && document.contains(opener) && typeof opener.focus === 'function') opener.focus();
        resolve(val);
      }
      function onKey(e) {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(isConfirm ? false : undefined); return; }
        if (e.key !== 'Tab') return;
        var items = [].filter.call(card.querySelectorAll(FOCUSABLE), function (n) { return !n.disabled; });
        if (!items.length) { e.preventDefault(); return; }
        var first = items[0], last = items[items.length - 1], a = document.activeElement;
        if (e.shiftKey && (a === first || !card.contains(a))) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && (a === last || !card.contains(a))) { e.preventDefault(); first.focus(); }
      }
      ok.addEventListener('click', function () { close(isConfirm ? true : undefined); });
      if (cancel) cancel.addEventListener('click', function () { close(false); });
      root.firstChild.addEventListener('click', function () { close(isConfirm ? false : undefined); });
      document.addEventListener('keydown', onKey, true);
      document.body.appendChild(root);
      // Konfirmasi destruktif: fokus awal ke "Batal" (aman); lainnya ke tombol utama.
      (opts.danger && cancel ? cancel : ok).focus();
    });
  }

  function toast(message, opts) {
    opts = opts || {};
    if (!document.body) return;
    injectStyle();
    if (!toastHost || !document.body.contains(toastHost)) {
      toastHost = el('div', 'bls-toasts');
      document.body.appendChild(toastHost);
    }
    var type = opts.type === 'success' || opts.type === 'error' ? opts.type : 'info';
    var t = el('div', 'bls-toast bls-toast--' + type, String(message == null ? '' : message));
    t.setAttribute('role', type === 'error' ? 'alert' : 'status');
    toastHost.appendChild(t);
    var ms = opts.duration > 0 ? opts.duration : (type === 'error' ? 7000 : 4000);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, ms);
  }

  window.BLSDialog = {
    confirm: function (m, o) { return open(m, o, true); },
    alert: function (m, o) { return open(m, o, false); },
    toast: toast
  };
})();
