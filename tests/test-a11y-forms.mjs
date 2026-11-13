// Tes aksesibilitas: (1) semua kontrol formulir SPT statis punya nama aksesibel,
// (2) baris dinamis Lampiran II/III memberi aria-label, (3) js/shared/a11y-tables.js.
// Butuh jsdom:  npm install --no-save jsdom && node tests/test-a11y-forms.mjs
import { JSDOM } from 'jsdom';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..') + '/';
let ok = 0, bad = 0; const t = (c, l) => { if (c) ok++; else { bad++; console.log('  ✗ GAGAL: ' + l); } };

// 1. Formulir SPT statis
const dir = ROOT + 'apps/spt/formulir_spt/';
for (const f of readdirSync(dir).filter((x) => x.endsWith('.html'))) {
  const d = new JSDOM(readFileSync(dir + f, 'utf8')).window.document;
  for (const e of d.querySelectorAll('input:not([type=hidden]),select,textarea')) {
    const named = e.getAttribute('aria-label') || e.getAttribute('aria-labelledby') || e.title
      || e.closest('label') || (e.id && d.querySelector(`label[for="${e.id}"]`));
    t(!!named, `${f}: kontrol tanpa nama aksesibel → ${e.outerHTML.slice(0, 80)}`);
    const al = (e.getAttribute('aria-label') || '').trim();
    if (al) t(al.length >= 3 && al.length <= 120, `${f}: panjang aria-label wajar → "${al}"`);
  }
}

// 2. Template baris dinamis
const l2 = readFileSync(dir + 'script_Lampiran_II.js', 'utf8');
t((l2.match(/<input[^>]*aria-label=/g) || []).length === 4, 'Lampiran II: 4 input per baris berlabel');
const l3 = readFileSync(dir + 'script_Lampiran_III.js', 'utf8');
t((l3.match(/<input[^>]*aria-label=/g) || []).length === 7, 'Lampiran III: 7 input per baris berlabel');

// 3. Helper tabel
const win = new JSDOM(`<body><h2>Jurnal Umum</h2><div><table id="a"><thead><tr><th>Tanggal</th><th colspan="2">Jumlah</th></tr></thead>
<tbody><tr><th>Kas</th><td>1</td></tr></tbody></table></div>
<table id="b" aria-label="Sudah ada"><tr><th>X</th></tr></table>
<table id="c"><caption>Cap</caption><tr><td>1</td></tr></table></body>`, { runScripts: 'outside-only', pretendToBeVisual: true }).window;
win.eval(readFileSync(ROOT + 'js/shared/a11y-tables.js', 'utf8'));
await new Promise((r) => setTimeout(r, 80)); // helper start() jalan di DOMContentLoaded
const q = (s) => win.document.querySelector(s);
t(q('#a thead th').getAttribute('scope') === 'col', 'th thead → scope=col');
t(q('#a thead th[colspan]').getAttribute('scope') === 'colgroup', 'th colspan → scope=colgroup');
t(q('#a tbody th').getAttribute('scope') === 'row', 'th tbody awal baris → scope=row');
t(q('#a').getAttribute('aria-label') === 'Jurnal Umum', 'nama tabel dari heading terdekat');
t(q('#b').getAttribute('aria-label') === 'Sudah ada', 'aria-label yang ada tidak ditimpa');
t(!q('#c').hasAttribute('aria-label'), 'tabel ber-caption tidak diberi aria-label');
const before = q('#a').outerHTML; win.BLSA11yTables.enhance(win.document);
t(q('#a').outerHTML === before, 'idempoten');


// 4. Landmark main + heading level-1 + tanpa lompatan level (halaman utama tiap modul)
const PAGES = ['index.html', 'apps/accounting/index.html', 'apps/excel/index.html', 'apps/sql-pq/index.html', 'apps/spt/index.html',
  'apps/spt/modul_pajak/index.html', 'apps/spt/tax_career/index.html', 'apps/pengajar/index.html', 'apps/game-hub/index.html',
  ...readdirSync(dir).filter((x) => x.endsWith('.html')).map((x) => 'apps/spt/formulir_spt/' + x)];
for (const pg of PAGES) {
  const d = new JSDOM(readFileSync(ROOT + pg, 'utf8')).window.document;
  t(!!d.querySelector('main,[role=main]'), `${pg}: ada landmark main`);
  const lv = [...d.querySelectorAll('h1,h2,h3,h4,h5,h6,[role=heading]')].filter((h) => !h.closest('template,[hidden],[role=dialog],.modal,dialog'))
    .map((h) => +(h.getAttribute('aria-level') || (h.tagName[1] || 0)));
  t(lv.filter((x) => x === 1).length === 1, `${pg}: tepat satu heading level 1 (ada ${lv.filter((x) => x === 1).length})`);
  const skip = lv.findIndex((x, i) => i && x > lv[i - 1] + 1);
  t(skip < 0, `${pg}: tanpa lompatan level heading (indeks ${skip})`);
}
// 5. Dedupe nama tabel
const w2 = new JSDOM('<body><h2>Rekap</h2><table id="p"><tr><td>1</td></tr></table><table id="q"><tr><td>2</td></tr></table></body>', { runScripts: 'outside-only', pretendToBeVisual: true }).window;
w2.eval(readFileSync(ROOT + 'js/shared/a11y-tables.js', 'utf8'));
await new Promise((r) => setTimeout(r, 80));
t(w2.document.getElementById('p').getAttribute('aria-label') === 'Rekap' && !w2.document.getElementById('q').hasAttribute('aria-label'), 'judul sama tidak dipakai ulang antar tabel');

console.log(`test-a11y-forms: ${ok} lulus, ${bad} gagal`);
process.exit(bad ? 1 : 0);
