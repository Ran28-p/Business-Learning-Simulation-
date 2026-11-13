/* formulir-steps.js — navigasi langkah + indikator kelengkapan untuk formulir SPT 1771 (Induk, Lampiran I–IV).
 * Disisipkan di atas .spt-container. TIDAK mengubah ID/nilai input maupun logika hitung; hanya MEMBACA draf
 * di localStorage (draft_spt_1771_induk, draft_lampiran_I..IV) untuk menghitung jumlah isian terisi.
 * "Terisi" = nilai tidak kosong dan bukan hanya 0/pemisah. Hanya indikator bantu — bukan validasi kebenaran. */
(function () {
  'use strict';
  var STEPS = [
    { file: '1771_induk.html', short: 'Induk', long: 'Formulir Induk 1771', key: 'draft_spt_1771_induk' },
    { file: '1771_Lampiran_I.html', short: 'Lamp. I', long: 'Lampiran I', key: 'draft_lampiran_I' },
    { file: '1771_Lampiran_II.html', short: 'Lamp. II', long: 'Lampiran II', key: 'draft_lampiran_II' },
    { file: '1771_Lampiran_III.html', short: 'Lamp. III', long: 'Lampiran III', key: 'draft_lampiran_III' },
    { file: '1771_Lampiran_IV.html', short: 'Lamp. IV', long: 'Lampiran IV', key: 'draft_lampiran_IV' }
  ];
  var cur = (location.pathname.split('/').pop() || '').toLowerCase();
  function filled(v) {
    if (v == null) return 0;
    if (Array.isArray(v)) return v.reduce(function (a, x) { return a + filled(x); }, 0);
    if (typeof v === 'object') return Object.keys(v).reduce(function (a, k) { return a + filled(v[k]); }, 0);
    var s = String(v).trim();
    return s && !/^[0.,\s\-()]*$/.test(s) ? 1 : 0;
  }
  function count(key) {
    try { var raw = localStorage.getItem(key); return raw ? filled(JSON.parse(raw)) : 0; } catch (e) { return 0; }
  }
  var host = document.querySelector('.spt-container');
  if (!host || !STEPS.some(function (s) { return s.file.toLowerCase() === cur; })) return;

  var st = document.createElement('style'); st.setAttribute('data-fs-steps', '');
  st.textContent = '.fs-steps{position:sticky;top:0;z-index:20;margin:-30px -30px 16px;padding:10px 16px;background:#f7f4ea;border-bottom:1px solid #cfc8b4;font-family:inherit}' +
    '.fs-steps ol{list-style:none;margin:0;padding:0;display:flex;gap:6px;overflow-x:auto}' +
    '.fs-steps li{flex:1 0 auto}.fs-steps a{display:flex;align-items:center;gap:6px;justify-content:center;min-height:44px;padding:0 12px;border:1px solid #cfc8b4;border-radius:8px;background:#fff;color:#172a66;text-decoration:none;font-size:13px;font-weight:600;white-space:nowrap}' +
    '.fs-steps a[aria-current="step"]{background:#172a66;color:#fff;border-color:#172a66}' +
    '.fs-steps a:focus-visible{outline:2px solid #c9962b;outline-offset:2px}' +
    '.fs-steps .fs-badge{font-size:11px;font-weight:700;padding:2px 6px;border-radius:999px;background:#e8e3d3;color:#33405f}' +
    '.fs-steps a[aria-current="step"] .fs-badge{background:#fff;color:#172a66}.fs-steps .fs-badge.is-done{background:#d9f0e0;color:#14532d}' +
    '@media (max-width:600px){.fs-steps{margin:-16px -16px 12px}}@media print{.fs-steps{display:none}}';
  document.head.appendChild(st);

  var nav = document.createElement('nav'); nav.className = 'fs-steps'; nav.setAttribute('aria-label', 'Langkah pengisian SPT 1771');
  var ol = document.createElement('ol'), badges = {};
  STEPS.forEach(function (s, i) {
    var li = document.createElement('li'), a = document.createElement('a');
    a.href = s.file; a.title = s.long; a.textContent = s.short + ' ';
    if (s.file.toLowerCase() === cur) a.setAttribute('aria-current', 'step');
    var b = document.createElement('span'); b.className = 'fs-badge'; a.appendChild(b); badges[s.key] = b;
    li.appendChild(a); ol.appendChild(li);
  });
  nav.appendChild(ol);
  var live = document.createElement('p'); live.className = 'fs-live'; live.setAttribute('role', 'status'); live.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)';
  nav.appendChild(live);
  host.insertBefore(nav, host.firstChild);

  function refresh() {
    var total = 0;
    STEPS.forEach(function (s) {
      var n = count(s.key); total += n;
      var b = badges[s.key]; b.textContent = n ? n + ' isian' : 'kosong';
      b.classList.toggle('is-done', n > 0);
    });
    live.textContent = total + ' isian terisi di seluruh formulir.';
  }
  refresh();
  var t = null;
  document.addEventListener('input', function () { clearTimeout(t); t = setTimeout(refresh, 400); });
  window.addEventListener('storage', refresh);
})();
