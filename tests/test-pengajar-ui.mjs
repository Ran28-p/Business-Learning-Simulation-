// Tes UI Ruang Pengajar (apps/pengajar) di jsdom: status impor, alasan penolakan, rekap usang, penjelas CSV,
// toast unduh/hapus, aksesibilitas wadah tabel, dan teks dari berkas dirender sebagai teks (bukan HTML).
// Butuh: npm i --no-save jsdom        Jalankan:  node tests/test-pengajar-ui.mjs
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let passed = 0, failed = 0;
const check = (c, l) => { if (c) passed++; else { failed++; console.log('  ✗ GAGAL: ' + l); } };
const src = (rel) => readFileSync(join(ROOT, rel), 'utf8');
const tick = (ms = 30) => new Promise((r) => setTimeout(r, ms));

const NOW = Date.now();
const iso = (daysAgo) => new Date(NOW - daysAgo * 86400000).toISOString();
const recap = (name, daysAgo, o = {}) => JSON.stringify({
  format: 'portal-belajar-rekap', version: 1, createdAt: iso(daysAgo), participant: { name, email: o.email || '' },
  modules: [{ id: 'excel', xp: o.xp || 50, level: 2, activities: o.act == null ? 6 : o.act, scorePct: o.score == null ? 80 : o.score, started: true, lastActive: iso(daysAgo) }], weak: []
});

async function boot() {
  const dom = new JSDOM(src('apps/pengajar/index.html'), { runScripts: 'outside-only', pretendToBeVisual: true, url: 'http://127.0.0.1/apps/pengajar/index.html' });
  const w = dom.window;
  const downloads = [];
  w.URL.createObjectURL = (b) => { downloads.push(b); return 'blob:test/' + downloads.length; };
  w.URL.revokeObjectURL = () => {};
  w.HTMLAnchorElement.prototype.click = function () { downloads.push({ a: this.getAttribute('download') }); };
  for (const f of ['js/shared/csv-utils.js', 'js/shared/cohort-engine.js', 'js/shared/bls-dialog.js', 'apps/pengajar/js/app.js']) w.eval(src(f));
  const $ = (id) => w.document.getElementById(id);
  const load = async (files) => {
    const input = $('tr-file');
    Object.defineProperty(input, 'files', { value: files.map(([n, c]) => new w.File([c], n, { type: 'application/json' })), configurable: true });
    input.dispatchEvent(new w.Event('change'));
    await tick(80);
  };
  return { w, $, load, downloads };
}

// ── 1. struktur & aksesibilitas statis
{
  const { w, $ } = await boot();
  check($('tr-results').hidden, 'hasil tersembunyi sebelum ada berkas');
  check($('tr-reasons').hidden && $('tr-fresh').hidden, 'status tambahan tersembunyi sebelum ada berkas');
  const wrap = $('tr-table-wrap');
  check(wrap.getAttribute('tabindex') === '0' && wrap.getAttribute('role') === 'region' && /Geser/.test(wrap.getAttribute('aria-label')), 'wadah tabel peserta: bisa difokus keyboard + berlabel');
  const regions = [...w.document.querySelectorAll('.tr-table-wrap')];
  check(regions.length === 2 && regions.every((r) => r.getAttribute('tabindex') === '0' && r.getAttribute('aria-label')), 'kedua wadah tabel berlabel & bisa difokus');
  check(!!w.document.querySelector('script[src$="bls-dialog.js"]'), 'halaman memuat bls-dialog.js (toast)');
  check($('tr-status').getAttribute('role') === 'status' && $('tr-csv-note').getAttribute('aria-live') === 'polite', 'status & catatan CSV diumumkan pembaca layar');
}

// ── 2. impor campuran: diterima, ditolak, usang
{
  const { w, $, load } = await boot();
  await load([
    ['ani.json', recap('Ani', 1)],
    ['budi.json', recap('Budi', 20, { score: 40, act: 9 })],
    ['rusak.json', '{bukan json'],
    ['lain.json', JSON.stringify({ format: 'lain' })],
    ['rusak2.json', '[[['],
  ]);
  check(/2 berkas rekap diterima/.test($('tr-status').textContent) && /3 berkas ditolak/.test($('tr-status').textContent), 'status lama tetap: 2 diterima, 3 ditolak');
  check(!$('tr-reasons').hidden && /bukan JSON yang valid \(2\)/.test($('tr-reasons').textContent) && /bukan berkas rekap Portal Belajar \(1\)/.test($('tr-reasons').textContent), 'alasan penolakan terkelompok dengan jumlah');
  check($('tr-rejected').children.length === 3 && /rusak\.json — bukan JSON yang valid/.test($('tr-rejected').textContent), 'daftar berkas ditolak tetap per berkas (kontrak lama)');
  check(!$('tr-fresh').hidden && /1 dari 2 rekap dibuat lebih dari 14 hari lalu/.test($('tr-fresh').textContent), 'peringatan rekap usang (1 dari 2)');
  check(!$('tr-results').hidden && $('tr-body').children.length === 2, 'tabel memuat 2 peserta');
  check(/CSV memuat semua 2 peserta/.test($('tr-csv-note').textContent), 'catatan CSV: semua peserta');
  check(!$('tr-drop').classList.contains('is-busy') && !$('tr-drop').closest('section').hasAttribute('aria-busy'), 'penanda sedang-membaca dilepas setelah selesai');

  // filter → catatan CSV mengikuti
  w.document.querySelector('#tr-filter button[data-filter="struggling"]').click();
  check(/CSV memuat 1 dari 2 peserta \(filter: peserta perlu perhatian\)/.test($('tr-csv-note').textContent), 'catatan CSV mengikuti filter');
  w.document.querySelector('#tr-filter button[data-filter="all"]').click();
  $('tr-search').value = 'zzz'; $('tr-search').dispatchEvent(new w.Event('input'));
  check($('tr-csv').disabled && /CSV memuat 0 dari 2/.test($('tr-csv-note').textContent), 'tanpa baris: tombol CSV nonaktif');
  $('tr-search').value = ''; $('tr-search').dispatchEvent(new w.Event('input'));
  check(!$('tr-csv').disabled, 'tombol CSV aktif lagi saat ada baris');
}

// ── 3. semua rekap segar → keterangan rentang tanggal, tanpa peringatan
{
  const { $, load } = await boot();
  await load([['a.json', recap('Ani', 1)], ['b.json', recap('Budi', 3)]]);
  check(!$('tr-fresh').hidden && !/⚠/.test($('tr-fresh').textContent) && /antara/.test($('tr-fresh').textContent), 'rekap segar: keterangan rentang, tanpa peringatan');
  check($('tr-reasons').hidden, 'tanpa penolakan: baris alasan tersembunyi');
}

// ── 4. unduh CSV: toast + nama berkas; hapus: toast + reset
{
  const { w, $, load, downloads } = await boot();
  await load([['a.json', recap('Ani', 1)], ['b.json', recap('Budi', 2)]]);
  $('tr-csv').click();
  check(downloads.some((d) => d.a && /^rekap-kelompok-\d{4}-\d{2}-\d{2}\.csv$/.test(d.a)), 'CSV diunduh dengan nama berstempel tanggal');
  const toasts = () => [...w.document.querySelectorAll('.bls-toast')].map((t) => t.textContent);
  check(toasts().some((t) => /CSV diunduh: 2 peserta/.test(t)), 'toast sukses unduh menyebut jumlah peserta');
  $('tr-clear').click();
  check($('tr-results').hidden && $('tr-body').children.length === 0, 'hapus: hasil tersembunyi');
  check($('tr-reasons').hidden && $('tr-fresh').hidden, 'hapus: status tambahan ikut bersih');
  check(toasts().some((t) => /Data 2 peserta dihapus dari halaman ini/.test(t)), 'toast hapus menyebut jumlah');
  const before = toasts().length; $('tr-clear').click();
  check(toasts().length === before, 'hapus saat kosong: tidak memunculkan toast menyesatkan');
}

// ── 5. teks dari berkas tidak pernah dirender sebagai HTML
{
  const { $, load } = await boot();
  await load([['x.json', recap('<img src=x onerror="window.__pwned=1">', 0)], ['<b>jahat</b>.json', '{x']]);
  check($('tr-body').querySelectorAll('img').length === 0 && /<img src=x/.test($('tr-body').textContent), 'nama peserta berbahaya dirender sebagai teks');
  check($('tr-rejected').querySelectorAll('b').length === 0 && /<b>jahat<\/b>\.json/.test($('tr-rejected').textContent), 'nama berkas berbahaya dirender sebagai teks');
  check($('tr-reasons').querySelectorAll('*').length === 0, 'baris alasan hanya teks');
}

console.log(`\ntest-pengajar-ui: ${passed} lolos, ${failed} gagal`);
process.exit(failed ? 1 : 0);
