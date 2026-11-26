// Pemeriksaan kualitas SEMUA pelajaran VBA. Dipakai oleh tests/test-vba-course.mjs dan scripts/check-vba-lessons.mjs.
// Mengembalikan daftar masalah (string); kosong = lulus.
import { loadVba } from './load-vba.mjs';

const REGULASI_STATUS = ['bukan-regulasi', 'ilustrasi', 'belum-ditinjau', 'ditinjau'];

export async function checkLessons() {
  const g = await loadVba();
  const { VBALessons: L, VBAGrader: G, VBAEngine: E } = g;
  const problems = []; const bad = (id, msg) => problems.push(`${id}: ${msg}`);
  const ids = new Set(); const levelIds = new Set(L.LEVELS.map((l) => l.id));
  let n = 0;
  for (const les of L.LESSONS) {
    n++; const id = les.id || `(pelajaran #${n})`;
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(les.id || '')) bad(id, 'id harus slug huruf kecil-angka-strip');
    if (ids.has(les.id)) bad(id, 'id ganda'); ids.add(les.id);
    if (!levelIds.has(les.level)) bad(id, `level ${les.level} tidak dikenal`);
    if (!L.KINDS.includes(les.kind)) bad(id, `kind "${les.kind}" tidak dikenal`);
    for (const k of ['title', 'topic', 'task']) if (!les[k] || typeof les[k] !== 'string') bad(id, `field ${k} kosong`);
    if (typeof les.minutes !== 'number' || les.minutes < 1) bad(id, 'minutes harus angka');
    if (!Array.isArray(les.learn) || !les.learn.length) bad(id, 'learn kosong');
    if (!Array.isArray(les.hints) || les.hints.length !== 3 || les.hints.some((x) => !x || x.length < 8)) bad(id, 'perlu tepat 3 petunjuk yang berisi');
    const q = les.quiz;
    if (!q || !q.q || !Array.isArray(q.options) || q.options.length < 2 || !(q.answer >= 0 && q.answer < q.options.length) || !q.why) bad(id, 'kuis tidak valid');
    if (q && new Set(q.options).size !== q.options.length) bad(id, 'opsi kuis ada yang kembar');
    if (les.regulasi) {
      if (!REGULASI_STATUS.includes(les.regulasi.status)) bad(id, `regulasi.status "${les.regulasi.status}" tidak dikenal`);
      if (les.regulasi.status === 'ditinjau' && !(les.regulasi.peninjau && les.regulasi.terakhirDicek)) bad(id, 'status "ditinjau" wajib memuat peninjau dan terakhirDicek');
      if (les.regulasi.status === 'belum-ditinjau' && !les.regulasi.sumber) bad(id, 'regulasi belum-ditinjau wajib memuat sumber');
    }
    if (JSON.stringify(les).match(/TODO|FIXME|lorem/i)) bad(id, 'masih ada TODO/FIXME');
    if (JSON.stringify(les.data(G.mulberry32(99), true)) !== JSON.stringify(les.data(G.mulberry32(7), true))) bad(id, 'data contoh tidak deterministik');
    if (!les.entry || !les.data || (!les.expect && !les.fn && les.kind !== 'predict')) bad(id, 'entry/data/expect belum lengkap');

    // contoh pada materi harus berjalan
    les.learn.filter((b) => b[0] === 'code').forEach((b, i) => {
      let m = null;
      try { const r = G.runDemo(les, b[1], { entry: b[2], promptFn: () => 'Uji' }); m = r.res.error ? r.res.error.message : null; } catch (e) { m = e.message; }
      if (m) bad(id, `contoh #${i + 1} gagal: ${m}`);
    });

    if (les.kind === 'predict') {
      let out = null;
      try { const r = G.runDemo(les, les.starter, { entry: les.entry, useSpecInputs: true }); out = r.res.error ? `ERR ${r.res.error.message}` : r.res.messages.map((x) => x.text).join('\n'); } catch (e) { out = `EXC ${e.message}`; }
      if (!les.predict || typeof les.predict.output !== 'string') bad(id, 'predict.output wajib ada');
      else {
        if (out !== les.predict.output) bad(id, `keluaran sebenarnya "${out}" ≠ predict.output "${les.predict.output}"`);
        if (les.quiz && les.quiz.options[les.quiz.answer] !== les.predict.output) bad(id, 'opsi jawaban benar harus sama persis dengan predict.output');
      }
      continue;
    }
    if (les.kind === 'parsons') {
      const P = les.parsons;
      if (!P || !Array.isArray(P.lines) || P.lines.length < 4) { bad(id, 'parsons.lines minimal 4 baris'); continue; }
      const order = P.lines.map((l, i) => [l, i]).filter(([l]) => !l.d).map(([, i]) => i);
      const rs = G.gradeParsons(les, order);
      if (!rs.ok) bad(id, `urutan kunci parsons tidak lulus: ${rs.headline}`);
      if (G.parsonsCode(les, order) !== les.solution) bad(id, 'solution harus sama dengan gabungan baris kunci parsons');
      if (!P.lines.some((l) => l.d) && false) bad(id, 'disarankan ada pengecoh');
      const withDistractor = P.lines.map((l, i) => i);
      if (P.lines.some((l) => l.d) && G.gradeParsons(les, withDistractor).ok) bad(id, 'memakai baris pengecoh seharusnya tidak lulus');
      const rev = order.slice().reverse();
      if (G.gradeParsons(les, rev).ok) bad(id, 'urutan terbalik seharusnya tidak lulus');
      continue;
    }

    // code / debug / refactor
    if (!les.solution) { bad(id, 'solution kosong'); continue; }
    const ok = G.grade(les, les.solution);
    if (!ok.ok) bad(id, `solusi referensi tidak lulus (${ok.stage}: ${ok.headline}${ok.error ? ' — ' + ok.error.text : ''})`);
    if (G.grade(les, les.starter).ok) bad(id, 'kerangka awal tidak boleh sudah lulus');
    (les.alts || []).forEach((a, i) => { const r = G.grade(les, a); if (!r.ok) bad(id, `alternatif #${i + 1} seharusnya lulus (${r.stage}: ${r.headline})`); });
    (les.wrongs || []).forEach((w, i) => {
      const r = G.grade(les, w.code);
      if (r.ok) bad(id, `contoh salah #${i + 1} seharusnya TIDAK lulus`);
      if (w.tip && !(r.tipIds || []).includes(w.tip)) bad(id, `contoh salah #${i + 1} seharusnya memunculkan umpan balik "${w.tip}" (dapat: ${(r.tipIds || []).join(',') || 'tidak ada'})`);
    });
    for (const m of les.misconceptions || []) { if (!m.id || !(m.re instanceof RegExp) || !m.text) bad(id, 'misconception harus punya id, re, text'); else if (!(les.wrongs || []).some((w) => w.tip === m.id)) bad(id, `misconception "${m.id}" belum punya contoh salah (wrongs) yang menguji`); }
    if (!(les.alts && les.alts.length) && !les.fn) bad(id, 'butuh minimal 1 solusi alternatif (alts) agar keluwesan penilai teruji');
    if (les.kind === 'debug' && G.grade(les, les.starter).stage === 'syntax') bad(id, 'pelajaran debug: kode awal harus bisa dibaca VBA (bug logika), bukan salah sintaks');
  }
  return { problems, count: L.LESSONS.length, ids: [...ids] };
}
