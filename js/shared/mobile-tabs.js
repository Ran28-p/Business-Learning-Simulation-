/* mobile-tabs.js — ubah beberapa panel yang bertumpuk di layar kecil menjadi tab (hanya di bawah breakpoint).
 *   <div data-mobile-tabs data-mobile-tabs-max="900" aria-label="…">
 *     <section data-tab-label="Editor" data-tab-order="1" data-tab-default>…</section>
 *     <aside   data-tab-label="Skema"  data-tab-order="2">…</aside>
 *   </div>
 * Di atas breakpoint: tidak ada yang berubah (tab dilepas, semua panel tampil). Panel tidak dihapus/dipindah dari DOM
 * (ID & event listener tetap) — hanya disembunyikan dengan kelas. ARIA: tablist/tab/tabpanel, panah kiri/kanan, Home/End. */
(function () {
  'use strict';
  var styled = false;
  function style() {
    if (styled) return; styled = true;
    var s = document.createElement('style'); s.setAttribute('data-bls-mtabs', '');
    s.textContent = '.bls-mtabs{display:flex;gap:6px;margin:0 0 12px;overflow-x:auto;padding-bottom:2px}' +
      '.bls-mtabs [role=tab]{flex:1 0 auto;min-height:44px;padding:0 14px;border:1px solid var(--ds-border,#e2dccb);border-radius:8px;background:var(--ds-surface-2,#f1ede3);color:var(--ds-text,#0b1432);font:inherit;font-weight:600;cursor:pointer;white-space:nowrap}' +
      '.bls-mtabs [role=tab][aria-selected=true]{background:var(--ds-primary,#172a66);border-color:var(--ds-primary,#172a66);color:var(--ds-on-primary,#fdfcf9)}' +
      '.bls-mtabs [role=tab]:focus-visible{outline:2px solid var(--ds-gold,#c9962b);outline-offset:2px}' +
      '.bls-mtab-off{display:none!important}';
    document.head.appendChild(s);
  }
  var seq = 0;
  function setup(host) {
    var max = parseInt(host.getAttribute('data-mobile-tabs-max') || '800', 10);
    var mq = window.matchMedia('(max-width:' + max + 'px)');
    var panels = [].filter.call(host.children, function (c) { return c.hasAttribute('data-tab-label'); });
    if (panels.length < 2) return;
    panels.sort(function (a, b) { return (+a.getAttribute('data-tab-order') || 0) - (+b.getAttribute('data-tab-order') || 0) || 0; });
    var bar = null, tabs = [], cur = 0, uid = 'bmt' + (++seq);
    panels.forEach(function (p, i) { if (p.hasAttribute('data-tab-default')) cur = i; });
    function select(i, focus) {
      cur = i;
      panels.forEach(function (p, k) {
        p.classList.toggle('bls-mtab-off', k !== i);
        tabs[k].setAttribute('aria-selected', String(k === i)); tabs[k].tabIndex = k === i ? 0 : -1;
      });
      if (focus) tabs[i].focus();
    }
    function on() {
      if (bar) return; style();
      bar = document.createElement('div'); bar.className = 'bls-mtabs'; bar.setAttribute('role', 'tablist');
      bar.setAttribute('aria-label', host.getAttribute('aria-label') || 'Panel');
      panels.forEach(function (p, i) {
        if (!p.id) p.id = uid + '-p' + i;
        p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', uid + '-t' + i);
        var b = document.createElement('button'); b.type = 'button'; b.id = uid + '-t' + i; b.setAttribute('role', 'tab');
        b.setAttribute('aria-controls', p.id); b.textContent = p.getAttribute('data-tab-label');
        b.addEventListener('click', function () { select(i, false); });
        b.addEventListener('keydown', function (e) {
          var n = null;
          if (e.key === 'ArrowRight') n = (i + 1) % panels.length; else if (e.key === 'ArrowLeft') n = (i - 1 + panels.length) % panels.length;
          else if (e.key === 'Home') n = 0; else if (e.key === 'End') n = panels.length - 1;
          if (n != null) { e.preventDefault(); select(n, true); }
        });
        tabs.push(b); bar.appendChild(b);
      });
      host.insertBefore(bar, host.firstChild); select(cur, false);
    }
    function off() {
      if (!bar) return;
      bar.parentNode.removeChild(bar); bar = null; tabs = [];
      panels.forEach(function (p) { p.classList.remove('bls-mtab-off'); p.removeAttribute('role'); p.removeAttribute('aria-labelledby'); });
    }
    function sync() { if (mq.matches) on(); else off(); }
    if (mq.addEventListener) mq.addEventListener('change', sync); else if (mq.addListener) mq.addListener(sync);
    sync();
  }
  function init() { [].forEach.call(document.querySelectorAll('[data-mobile-tabs]'), setup); }
  window.BLSMobileTabs = { init: init };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
