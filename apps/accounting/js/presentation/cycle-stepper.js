/* cycle-stepper.js — panel "Siklus akuntansi" di atas halaman siklus (Jurnal → … → Penutup).
 * Murni tampilan/navigasi: tombol memicu klik pada tautan sidebar yang sudah ada (data-page), sehingga routing,
 * state, dan guard aplikasi tetap dipakai apa adanya. Tampil hanya saat halaman aktif termasuk siklus.
 * Sumber halaman aktif: kelas "active" pada .sidebar-menu a[data-page] (dipantau lewat MutationObserver). */
(function () {
  'use strict';
  var STEPS = [
    ['jurnal', 'Jurnal'], ['buku-besar', 'Buku Besar'], ['neraca-saldo', 'Neraca Saldo'], ['penyesuaian', 'Penyesuaian'],
    ['worksheet', 'Worksheet'], ['laporan', 'Laporan'], ['penutup', 'Penutup']
  ];
  function start() {
    var main = document.querySelector('.main-wrapper'), menu = document.querySelector('.sidebar-menu');
    if (!main || !menu || document.getElementById('cycleStepper')) return;
    var st = document.createElement('style'); st.setAttribute('data-cycle-stepper', '');
    st.textContent = '.cycle-stepper{margin:0 0 16px;padding:10px 12px;border:1px solid var(--border-color);border-radius:10px;background:var(--bg-secondary)}' +
      '.cycle-stepper__title{margin:0 0 8px;font-size:.75rem;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--text-light)}' +
      '.cycle-stepper ol{list-style:none;margin:0;padding:0;display:flex;gap:6px;overflow-x:auto;counter-reset:cs}' +
      '.cycle-stepper li{flex:1 0 auto;counter-increment:cs}' +
      '.cycle-stepper button{display:flex;align-items:center;gap:6px;justify-content:center;width:100%;min-height:44px;padding:0 12px;border:1px solid var(--border-color);border-radius:8px;background:var(--bg-primary);color:var(--text-primary);font:inherit;font-size:.8125rem;font-weight:600;white-space:nowrap;cursor:pointer}' +
      '.cycle-stepper button::before{content:counter(cs);display:inline-grid;place-items:center;width:20px;height:20px;border-radius:50%;background:var(--border-color);font-size:.6875rem}' +
      '.cycle-stepper button[aria-current="step"]{background:var(--ds-primary);border-color:var(--ds-primary);color:var(--ds-on-primary)}' +
      '.cycle-stepper button[aria-current="step"]::before{background:var(--ds-white);color:var(--ds-primary)}' +
      '.cycle-stepper button:focus-visible{outline:2px solid var(--ds-gold);outline-offset:2px}' +
      '@media print{.cycle-stepper{display:none}}';
    document.head.appendChild(st);
    var nav = document.createElement('nav'); nav.id = 'cycleStepper'; nav.className = 'cycle-stepper'; nav.hidden = true;
    nav.setAttribute('aria-label', 'Siklus akuntansi');
    var h = document.createElement('p'); h.className = 'cycle-stepper__title'; h.textContent = 'Siklus akuntansi'; nav.appendChild(h);
    var ol = document.createElement('ol'), btns = {};
    STEPS.forEach(function (s) {
      var li = document.createElement('li'), b = document.createElement('button');
      b.type = 'button'; b.textContent = s[1]; b.setAttribute('data-step', s[0]);
      b.addEventListener('click', function () {
        var link = menu.querySelector('a[data-page="' + s[0] + '"]'); if (link) link.click();
      });
      btns[s[0]] = b; li.appendChild(b); ol.appendChild(li);
    });
    nav.appendChild(ol); main.insertBefore(nav, main.firstChild);
    function sync() {
      var a = menu.querySelector('a[data-page].active'), page = a && a.getAttribute('data-page');
      var inCycle = !!(page && btns[page]);
      nav.hidden = !inCycle;
      Object.keys(btns).forEach(function (k) { if (k === page) btns[k].setAttribute('aria-current', 'step'); else btns[k].removeAttribute('aria-current'); });
    }
    new MutationObserver(sync).observe(menu, { subtree: true, attributes: true, attributeFilter: ['class'] });
    sync();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
