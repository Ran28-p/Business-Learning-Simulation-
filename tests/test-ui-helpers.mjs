// Tes helper UI baru (jsdom): mobile-tabs, table-scroll, formulir-steps.   npm i --no-save jsdom && node tests/test-ui-helpers.mjs
import { JSDOM } from 'jsdom';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..') + '/';
const src = (p) => readFileSync(R + p, 'utf8');
let ok = 0, bad = 0; const t = (c, l) => { if (c) ok++; else { bad++; console.log('  ✗ GAGAL: ' + l); } };
const wait = (ms = 60) => new Promise((r) => setTimeout(r, ms));
const mk = (html, opts = {}) => new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, ...opts }).window;

// ── mobile-tabs
{
  const w = mk('<body><div id="h" data-mobile-tabs data-mobile-tabs-max="900" aria-label="Bagian"><aside id="s" data-tab-label="Skema" data-tab-order="2">S</aside><section id="e" data-tab-label="Editor" data-tab-order="1" data-tab-default>E</section></div></body>');
  let matches = true; const ls = [];
  w.matchMedia = () => ({ get matches() { return matches; }, addEventListener: (_, f) => ls.push(f) });
  w.eval(src('js/shared/mobile-tabs.js')); await wait();
  const D = w.document, tabs = [...D.querySelectorAll('[role=tab]')];
  t(!!D.querySelector('[role=tablist]'), 'mobile-tabs: tablist muncul di layar kecil');
  t(tabs.map((b) => b.textContent).join() === 'Editor,Skema', 'mobile-tabs: urutan mengikuti data-tab-order');
  t(tabs[0].getAttribute('aria-selected') === 'true' && D.getElementById('s').classList.contains('bls-mtab-off') && !D.getElementById('e').classList.contains('bls-mtab-off'), 'mobile-tabs: panel bawaan tampil, lainnya disembunyikan');
  tabs[1].click(); t(!D.getElementById('s').classList.contains('bls-mtab-off') && D.getElementById('e').classList.contains('bls-mtab-off'), 'mobile-tabs: klik tab berganti panel');
  tabs[1].dispatchEvent(new w.KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true })); t(tabs[0].getAttribute('aria-selected') === 'true', 'mobile-tabs: panah kiri');
  t(D.getElementById('s') && D.getElementById('s').getAttribute('role') === 'tabpanel' && D.getElementById('s').getAttribute('aria-labelledby'), 'mobile-tabs: tabpanel + aria-labelledby');
  matches = false; ls.forEach((f) => f());
  t(!D.querySelector('[role=tablist]') && !D.querySelector('.bls-mtab-off') && !D.getElementById('s').getAttribute('role'), 'mobile-tabs: di layar lebar semua dilepas');
}
// ── table-scroll
{
  const w = mk('<body><h2>Rekap</h2><div><table id="a"><tr><td>1</td></tr></table></div><div style="overflow-x:auto"><table id="b"><tr><td>2</td></tr></table></div></body>');
  w.eval(src('js/shared/table-scroll.js')); await wait();
  const D = w.document, a = D.getElementById('a');
  t(a.parentElement.classList.contains('bls-table-scroll') && a.parentElement.getAttribute('role') === 'region' && a.parentElement.tabIndex === 0, 'table-scroll: tabel dibungkus region fokusable');
  t(/Rekap/.test(a.parentElement.getAttribute('aria-label')), 'table-scroll: nama dari heading terdekat');
  t(!D.getElementById('b').parentElement.classList.contains('bls-table-scroll'), 'table-scroll: tidak membungkus tabel yang induknya sudah scroll');
  D.body.insertAdjacentHTML('beforeend', '<div><table id="c"><tr><td>3</td></tr></table></div>'); await wait();
  t(D.getElementById('c').parentElement.classList.contains('bls-table-scroll'), 'table-scroll: tabel dinamis ikut dibungkus');
  w.BLSTableScroll.wrap(D); t(D.querySelectorAll('.bls-table-scroll').length === 2, 'table-scroll: idempoten');
}
// ── formulir-steps
{
  const w = mk('<body><div class="spt-container"><h2>x</h2></div></body>', { url: 'http://localhost/apps/spt/formulir_spt/1771_Lampiran_I.html' });
  w.localStorage.setItem('draft_spt_1771_induk', JSON.stringify({ a: '10', b: '0', c: ' ', d: 'PT X' }));
  w.localStorage.setItem('draft_lampiran_III', JSON.stringify([{ x: '5', y: '0' }, { x: '' }]));
  w.eval(src('apps/spt/formulir_spt/formulir-steps.js'));
  const D = w.document, links = [...D.querySelectorAll('.fs-steps a')];
  t(links.length === 5 && D.querySelector('.fs-steps').getAttribute('aria-label'), 'steps: 5 langkah + aria-label');
  t(D.querySelector('.fs-steps a[aria-current=step]').title === 'Lampiran I', 'steps: halaman aktif ditandai aria-current');
  const badge = (i) => links[i].querySelector('.fs-badge').textContent;
  t(badge(0) === '2 isian', `steps: Induk menghitung hanya isian bermakna (dapat "${badge(0)}")`);
  t(badge(1) === 'kosong' && badge(3) === '1 isian', 'steps: kosong vs terisi (Lamp. III array bersarang)');
  t(D.querySelector('.spt-container').firstChild === D.querySelector('.fs-steps'), 'steps: nav di paling atas container');
}
console.log(`test-ui-helpers: ${ok} lulus, ${bad} gagal`); process.exit(bad ? 1 : 0);
