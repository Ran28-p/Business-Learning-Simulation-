// Pengujian logika murni js/shared/progress-merge.js (Node.js, tanpa browser).
// Skenario inti: dua perangkat (ponsel offline vs laptop) menyimpan progres berbeda —
// penggabungan TIDAK boleh membuang percobaan/XP salah satunya.
//
// Jalankan: node tests/test-progress-merge.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
globalThis.window = globalThis;
new Function(fs.readFileSync(path.join(__dirname, '../js/shared/progress-merge.js'), 'utf-8'))();
const P = globalThis.SptProgress;
if (!P) { console.log('FATAL: window.SptProgress tidak terdefinisi'); process.exit(1); }

let pass = 0, fail = 0;
function check(label, actual, expected) {
  if (JSON.stringify(actual) === JSON.stringify(expected)) pass++;
  else { fail++; console.log(`FAIL: ${label}\n  expected: ${JSON.stringify(expected)}\n  actual:   ${JSON.stringify(actual)}`); }
}
const h = (n, over) => Object.assign({ date: '1/10/2026', module: '1770 SS', mode: 'form', score: n }, over);

// --- skenario dua perangkat -------------------------------------------------------
const phone = { xp: 500, level: 3, history: [h(1), h(2), h(3), h(4), h(5)], email: 'a@b.id', displayName: 'Ani', updatedAt: 1000 };
const laptop = { xp: 300, level: 2, history: [h(1), h(2), h(6)], email: 'a@b.id', displayName: 'Ani', updatedAt: 9000 }; // jam laptop lebih maju
const m = P.mergeUser(phone, laptop);
check('XP = tertinggi walau salinan lain lebih baru', m.xp, 500);
check('level dihitung ulang dari XP gabungan', m.level, 3);
check('semua 5 percobaan ponsel + 1 milik laptop bertahan', m.history.map((e) => e.score).sort(), [1, 2, 3, 4, 5, 6]);
check('updatedAt = terbesar', m.updatedAt, 9000);
check('arah merge simetris (isi sama)', P.mergeUser(laptop, phone).history.map((e) => e.score).sort(), [1, 2, 3, 4, 5, 6]);
check('merge tidak mengubah input', phone.history.length, 5);

// --- duplikat ---------------------------------------------------------------------
check('entri sama persis di dua sisi dihitung satu', P.mergeHistory([h(1)], [h(1)]).length, 1);
check('dua percobaan kembar di satu perangkat tetap dua', P.mergeHistory([h(7), h(7)], [h(7)]).length, 2);
check('kembar di kedua sisi tidak berlipat', P.mergeHistory([h(7), h(7)], [h(7), h(7)]).length, 2);
check('urutan: lokal dulu, lalu tambahan cloud', P.mergeHistory([h(1), h(2)], [h(3)]).map((e) => e.score), [1, 2, 3]);

// --- data kosong / rusak ----------------------------------------------------------
check('remote kosong → lokal utuh', P.mergeUser(phone, {}).xp, 500);
check('lokal kosong → remote utuh', P.mergeUser({}, laptop).history.length, 3);
check('history bukan array tidak crash', P.mergeUser({ xp: 10, history: 'x' }, { xp: 5, history: null }).history, []);
check('xp bukan angka dianggap 0', P.mergeUser({ xp: 'abc' }, { xp: 40 }).xp, 40);
check('level minimum 1', P.mergeUser({}, {}).level, 1);
check('level pada batas 200 XP', P.levelFromXp(200), 2);
check('nama dari sisi yang lebih baru', P.mergeUser({ displayName: 'Lama', updatedAt: 1 }, { displayName: 'Baru', updatedAt: 2 }).displayName, 'Baru');
check('nama kosong di sisi baru → pakai sisi lama', P.mergeUser({ displayName: 'Lama', updatedAt: 1 }, { displayName: '', updatedAt: 2 }).displayName, 'Lama');

// --- batas riwayat (#7) -----------------------------------------------------------
const u = { history: [] };
for (let i = 0; i < 600; i++) P.pushHistory(u, h(i));
check('pushHistory memangkas ke 500', u.history.length, 500);
check('yang tersisa = 500 TERBARU', [u.history[0].score, u.history[499].score], [100, 599]);
check('pushHistory membuat array bila belum ada', P.pushHistory({}, h(1)).length, 1);
const big = Array.from({ length: 700 }, (_, i) => h(i));
check('mergeHistory juga dibatasi 500', P.mergeHistory(big, []).length, 500);
check('batas 500 jauh di bawah batas rules (9999)', P.MAX_HISTORY < 10000, true);

console.log(`\n${fail ? '❌' : '✅'} progress-merge: ${pass} lulus, ${fail} gagal`);
process.exit(fail ? 1 : 0);
