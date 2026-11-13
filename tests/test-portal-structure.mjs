// Tes statis struktur portal (index.html): urutan bagian & ID yang dipakai JS. Tanpa browser.
//   Urutan: banner lanjutkan → intro → modul → Game Hub → aktivitas/pencapaian → progres → analitik.
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
let ok = 0, bad = 0; const t = (c, l) => { if (c) ok++; else { bad++; console.log('  ✗ GAGAL: ' + l); } };
const pos = (needle) => html.indexOf(needle);
const order = [
  ['resume banner', 'id="resumeBanner"'], ['intro', 'class="hub-intro"'], ['panduan mulai', 'id="startGuide"'], ['modul belajar', 'aria-labelledby="modulTitle"'],
  ['banner Game Hub', 'id="ghBanner"'], ['aktivitas & pencapaian', 'class="hub-columns"'], ['progres', 'id="progressPanel"'], ['analitik', 'id="analyticsPanel"'],
];
order.forEach(([n, k]) => t(pos(k) > 0, `${n} ada (${k})`));
for (let i = 1; i < order.length; i++) t(pos(order[i - 1][1]) < pos(order[i][1]), `urutan: ${order[i - 1][0]} sebelum ${order[i][0]}`);
for (const id of ['resumeBanner', 'resumeBannerLabel', 'resumeBannerBtn', 'ghBanner', 'progressTotals', 'recentList', 'achievementList', 'progressGrid', 'cloudBox', 'cloudStatus', 'recList', 'btnRecap'])
  t((html.match(new RegExp(`id="${id}"`, 'g')) || []).length === 1, `id="${id}" tepat satu`);
t(['spt', 'accounting', 'excel', 'sqlpq'].every((m) => html.includes(`data-mod-id="${m}"`)), '4 kartu modul ada');
t((html.match(/<div/g) || []).length === (html.match(/<\/div>/g) || []).length, 'tag <div> seimbang');
t((html.match(/<section/g) || []).length === (html.match(/<\/section>/g) || []).length, 'tag <section> seimbang');
t((html.match(/<a[\s>]/g) || []).length === (html.match(/<\/a>/g) || []).length, 'tag <a> seimbang');
// Tahap 6: panduan "baru mulai" tersembunyi secara bawaan (tanpa JS tidak tampil menyesatkan), 4 tujuan → 4 modul, tautan nyata
t(/<section class="start-guide" id="startGuide"[^>]*\shidden>/.test(html), 'panduan mulai: hidden bawaan');
const guide = (html.match(/id="startGuide"[\s\S]*?<\/section>/) || [''])[0];
t(['spt', 'accounting', 'excel', 'sql-pq'].every((m) => guide.includes(`href="./apps/${m}/index.html"`)), 'panduan mulai: tautan ke 4 modul');
t((guide.match(/class="start-guide__item"/g) || []).length === 4, 'panduan mulai: tepat 4 pilihan');
console.log(`test-portal-structure: ${ok} lulus, ${bad} gagal`); process.exit(bad ? 1 : 0);
