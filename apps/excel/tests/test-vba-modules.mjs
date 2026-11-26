// Pengujian modul logika murni VBA Interaktif: progres/migrasi/ulangan/rekap/tautan, tes penempatan, paket pengajar.
import { loadVba } from './lib/load-vba.mjs';

const g = await loadVba();
const { VBAProgress: P, VBAPlacement: PL, VBAPacks: K, VBAGrader: G, VBALessons: L, VBAEngine: E, VBASheet: S } = g;
let pass = 0; let fail = 0;
function check(label, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (ok) pass += 1; else { fail += 1; console.log(`FAIL: ${label}\n  expected: ${JSON.stringify(expected)}\n  actual:   ${JSON.stringify(actual)}`); }
}
const NOW = Date.UTC(2026, 10, 16);

// ---- progres & migrasi ----
{
  const v1 = { v: 1, current: 'variabel', lessons: { sapa: { done: true, score: 85, wrong: 1, hints: 1, solution: false, quiz: true }, rusak: 5 }, drafts: { sapa: 'Sub X()', besar: 'x'.repeat(30000) } };
  const m = P.migrate(v1, 'sapa');
  check('migrasi v1 → v2: versi', m.v, 2);
  check('migrasi: id & skor dipertahankan', [m.lessons.sapa.done, m.lessons.sapa.score, m.current], [true, 85, 'variabel']);
  check('migrasi: entri rusak dibuang', 'rusak' in m.lessons, false);
  check('migrasi: draf dipotong batas', m.drafts.besar.length, P.LIMITS.draft);
  check('migrasi: kolom baru default', [m.review, m.placement, m.profile.name], [{}, null, '']);
  check('migrasi sampah → store kosong', P.migrate('x', 'a').current, 'a');
  const out = P.importJson(P.exportJson(m, NOW), 'sapa');
  check('ekspor → impor roundtrip', [out.ok, out.store.lessons.sapa.score], [true, 85]);
  check('impor: format salah ditolak', P.importJson('{"a":1}').ok, false);
  check('impor: bukan JSON ditolak', P.importJson('{{').ok, false);
  check('impor: versi lebih baru ditolak', P.importJson(JSON.stringify({ format: 'bls-vba-progress', version: 99, store: {} })).ok, false);
  const a = P.emptyStore('sapa'); a.lessons.sapa = { done: true, score: 60, wrong: 2, hints: 1, solution: false, quiz: false };
  const b = P.emptyStore('sapa'); b.lessons.sapa = { done: false, score: 90, wrong: 0, hints: 0, solution: true, quiz: true }; b.lessons.variabel = { done: true, score: 100, wrong: 0, hints: 0, solution: false, quiz: false };
  const mg = P.mergeStores(a, b);
  check('gabung: terbaik per pelajaran', [mg.lessons.sapa.score, mg.lessons.sapa.done, mg.lessons.sapa.quiz, !!mg.lessons.variabel], [90, true, true, true]);
}
// ---- ulangan berjarak ----
{
  const st = P.emptyStore('sapa'); st.lessons.sapa = { done: true, score: 100, wrong: 0, hints: 0, solution: false, quiz: true };
  P.startReview(st, 'sapa', NOW);
  check('ulangan pertama jatuh tempo 1 hari', st.review.sapa.due - NOW, P.DAY);
  check('belum jatuh tempo', P.dueReviews(st, L.LESSONS, NOW), []);
  check('jatuh tempo setelah 1 hari', P.dueReviews(st, L.LESSONS, NOW + P.DAY), ['sapa']);
  P.scheduleReview(st, 'sapa', true, NOW + P.DAY); check('benar → langkah 1 (3 hari)', [st.review.sapa.step, (st.review.sapa.due - (NOW + P.DAY)) / P.DAY], [1, 3]);
  P.scheduleReview(st, 'sapa', true, NOW); check('benar lagi → langkah 2 (7 hari)', st.review.sapa.step, 2);
  P.scheduleReview(st, 'sapa', false, NOW); check('salah → kembali ke langkah 0 (1 hari)', [st.review.sapa.step, (st.review.sapa.due - NOW) / P.DAY], [0, 1]);
  for (let i = 0; i < 9; i++) P.scheduleReview(st, 'sapa', true, NOW); check('langkah dibatasi', st.review.sapa.step, P.INTERVALS_DAYS.length - 1);
  st.lessons.sapa.done = false; check('pelajaran belum selesai tak diulang', P.dueReviews(st, L.LESSONS, NOW + 999 * P.DAY), []);
}
// ---- rekap & tautan ----
{
  const st = P.emptyStore('sapa'); st.profile.name = '=HYPERLINK("x")'; st.lessons.sapa = { done: true, score: 85, wrong: 1, hints: 1, solution: false, quiz: true };
  const csv = P.recapCsv(st, L.LESSONS, NOW);
  check('CSV: baris per pelajaran + meta + header + ringkasan', csv.trim().split('\n').length, L.LESSONS.length + 3);
  check('CSV: injeksi rumus dinetralkan', /nama='=HYPERLINK/.test(csv) || /'=HYPERLINK/.test(csv), true);
  check('CSV: ringkasan', /selesai=1\//.test(csv), true);
  check('tautan ?lesson=', P.parseDeepLink('?lesson=variabel', '', L.LESSONS), 'variabel');
  check('tautan #lesson=', P.parseDeepLink('', '#lesson=sapa', L.LESSONS), 'sapa');
  check('tautan id tak dikenal diabaikan', P.parseDeepLink('?lesson=../../x', '', L.LESSONS), null);
}
// ---- tes penempatan ----
{
  for (const q of PL.QUESTIONS) {
    if (!q.code) { check(`penempatan ${q.id}: kunci valid`, q.answer >= 0 && q.answer < q.options.length, true); continue; }
    const wb = S.Workbook.fromSpec({ sheets: { Data: [['x']] } }); const r = E.run(E.parse(q.code), wb, 'T', [], {});
    check(`penempatan ${q.id}: keluaran sebenarnya = opsi kunci`, [r.error ? r.error.message : r.messages.map((m) => m.text).join('\n'), q.options[q.answer]], [q.output, q.output]);
  }
  const all = Object.fromEntries(PL.QUESTIONS.map((q) => [q.id, q.answer]));
  check('semua benar → level 6', PL.recommend(all, L.LESSONS).level, 6);
  check('semua salah → level 1 pelajaran pertama', [PL.recommend({}, L.LESSONS).level, PL.recommend({}, L.LESSONS).lessonId], [1, L.LESSONS[0].id]);
  const mid = { ...all, p3a: -1 }; check('salah di level 3 → mulai level 3', PL.recommend(mid, L.LESSONS).level, 3);
  check('12 soal, 2 per level', [PL.QUESTIONS.length, [1, 2, 3, 4, 5, 6].every((l) => PL.QUESTIONS.filter((q) => q.level === l).length === 2)], [12, true]);
}
// ---- paket pengajar ----
{
  const sheets = { Nilai: [['Nama', 'UTS', 'UAS', 'Akhir'], ['Ani', 80, 90, null], ['Budi', 60, 70, null], ['Cici', 90, 100, null]] };
  const solution = 'Sub HitungAkhir()\n    Dim i As Long\n    For i = 2 To Cells(Rows.Count, 1).End(xlUp).Row\n        Cells(i, 4).Value = Cells(i, 2).Value * 0.4 + Cells(i, 3).Value * 0.6\n    Next i\n    MsgBox "Selesai"\nEnd Sub';
  const c1 = K.buildCase(sheets, 'Nilai', solution, 'HitungAkhir', []);
  check('buildCase dari solusi: tanpa error', !!c1.case && !c1.error, true);
  check('buildCase: sel hasil terekam', [c1.case.expect.cells['Nilai!D2'], c1.case.expect.cells['Nilai!D3'], c1.case.expect.messages], [86, 66, ['Selesai']]);
  const sheets2 = { Nilai: [['Nama', 'UTS', 'UAS', 'Akhir'], ['Dedi', 50, 50, null], ['Eka', 100, 100, null]] };
  const c2 = K.buildCase(sheets2, 'Nilai', solution, 'HitungAkhir', []);
  const pack = { format: 'bls-vba-pack', version: 1, id: 'kelas-a', title: 'Kelas A', author: 'Bu Rina', lessons: [{ id: 'nilai-akhir', title: 'Nilai akhir', task: 'Hitung nilai akhir 40% UTS + 60% UAS di kolom D, lalu tampilkan "Selesai".', entry: 'HitungAkhir', starter: 'Sub HitungAkhir()\n\nEnd Sub', solution, hints: ['Pakai For.'], requires: ['For'], cases: [c1.case, c2.case] }] };
  const v = K.validatePack(pack); check('paket valid', [v.ok, v.errors], [true, []]);
  const ids = K.register(pack, L);
  const les = L.LESSONS.find((x) => x.id === ids[0]);
  check('paket terdaftar di level 8', [!!les, les && les.level], [true, 8]);
  const okRes = G.grade(les, solution); check('solusi guru lulus pada data contoh + data uji tersembunyi', [okRes.ok, okRes.hiddenTested], [true, 3]);
  check('hardcode ditolak oleh paket', G.grade(les, 'Sub HitungAkhir()\n Cells(2, 4).Value = 86\n Cells(3, 4).Value = 66\n Cells(4, 4).Value = 96\n MsgBox "Selesai"\nEnd Sub').ok, false);
  check('konsep wajib (For) dicek', G.grade(les, 'Sub HitungAkhir()\n Cells(2, 4).Value = 86\nEnd Sub').uses.some((u) => !u.ok), true);
  check('kerangka awal tidak lulus', G.grade(les, les.starter).ok, false);
  K.register(pack, L); check('register ulang mengganti (tidak menggandakan)', L.LESSONS.filter((x) => x.pack && x.pack.id === 'kelas-a').length, 1);
  K.unregister('kelas-a', L); check('unregister', L.LESSONS.some((x) => x.pack), false);
  const json = K.toJson(pack); check('JSON roundtrip', K.fromJson(json).ok, true);
  check('JSON rusak ditolak', K.fromJson('{{').ok, false);
  const bad = JSON.parse(json); bad.lessons[0].requires = ['(a+)+$']; check('requires di luar daftar putih ditolak (cegah ReDoS)', K.validatePack(bad).ok, false);
  const bad2 = JSON.parse(json); bad2.lessons[0].entry = 'x; DROP'; check('entry tidak valid ditolak', K.validatePack(bad2).ok, false);
  const bad3 = JSON.parse(json); bad3.id = '../x'; check('id paket tidak valid ditolak', K.validatePack(bad3).ok, false);
  const bad4 = JSON.parse(json); bad4.lessons[0].cases[0].expect.cells['x'] = 1; check('alamat sel tidak valid ditolak', K.validatePack(bad4).ok, false);
  const bad5 = JSON.parse(json); bad5.lessons[0].cases[0].sheets.Nilai[1][0] = { evil: 1 }; check('tipe sel tak dikenal ditolak', K.validatePack(bad5).ok, false);
  const store = { _d: {}, getItem(k) { return this._d[k] || null; }, setItem(k, v) { this._d[k] = v; } };
  K.saveStored(store, [pack, { format: 'x' }]); check('muat dari penyimpanan menyaring paket tidak valid', K.loadStored(store).length, 1);
  check('parseTsv: angka Indonesia, kosong, rumus', K.parseTsv('Nama\tJumlah\tTotal\nAni\t1.250,5\t=B2*2\nBudi\t3\t\n'), [['Nama', 'Jumlah', 'Total'], ['Ani', 1250.5, '=B2*2'], ['Budi', 3, null]]);
  check('parseTsv: nol di depan tetap teks', K.parseTsv('007')[0][0], '007');
  check('buildCase melaporkan error kode solusi', K.buildCase(sheets, 'Nilai', 'Sub X()\n x = 1 / 0\nEnd Sub', 'X', []).error.number, 11);
}

console.log(`\nVBA modules: ${pass} lulus, ${fail} gagal`);
if (fail) process.exit(1);
