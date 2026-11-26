/* vba-grader.js — penilai otomatis jawaban VBA. Menjalankan kode siswa pada data contoh DAN data uji
 * tersembunyi (acak berbenih), membandingkan sel, pesan, format, serta pemakaian konsep yang diminta.
 * Menempel ke globalThis.VBAGrader. Bergantung: vba-sheet.js, vba-interpreter.js. */
(function (g) {
  'use strict';
  const S = g.VBASheet; const E = g.VBAEngine;

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const HIDDEN_SEEDS = [1103, 2207, 3301];

  function stripCode(code) {
    return code.split(/\r?\n/).map((l) => l.replace(/"(?:[^"]|"")*"/g, '""').replace(/'.*$/, '')).join('\n');
  }

  function sameValue(a, b) {
    const na = a === undefined || a === null || a === '' ? null : a;
    const nb = b === undefined || b === null || b === '' ? null : b;
    if (na === null || nb === null) return na === nb;
    if (typeof na === 'number' && typeof nb === 'number') return Math.abs(na - nb) <= 1e-6 * Math.max(1, Math.abs(nb));
    return na === nb;
  }
  function showVal(v) {
    if (v === null || v === undefined || v === '') return '(kosong)';
    if (typeof v === 'number') return Number.isInteger(v) ? v.toLocaleString('id-ID') : String(Math.round(v * 1e6) / 1e6).replace('.', ',');
    return `"${v}"`;
  }
  function locate(key) {
    const m = /^(.+)!([A-Z]+)(\d+)$/.exec(key);
    return { sheet: m[1], r: parseInt(m[3], 10), c: S.colToNum(m[2]) };
  }
  function cellKeyOf(sheet, r, c) { return `${sheet}!${S.addr(r, c)}`; }

  function snapshotValues(wb) {
    const out = new Map();
    for (const sh of wb.sheets) for (const [k, cell] of sh.cells) {
      const r = Math.floor(k / 20000); const c = k % 20000;
      out.set(cellKeyOf(sh.name, r, c), sh.getValue(r, c));
    }
    return out;
  }
  const inFree = (key, free) => (free || []).some((rng) => {
    const m = /^(.+)!(.+)$/.exec(rng); const k = locate(key); if (!m || m[1] !== k.sheet) return false;
    const a = S.parseAddress(m[2]); return a && k.r >= a.r1 && k.r <= a.r2 && k.c >= a.c1 && k.c <= a.c2;
  });

  function normalizeExpect(ex) {
    const groups = ex.groups ? ex.groups.slice() : [{ label: 'Hasil pada lembar kerja', cells: ex.cells || {} }];
    return { groups, messages: ex.messages, messagesLabel: ex.messagesLabel, fmt: ex.fmt, formulas: ex.formulas, free: ex.free };
  }

  // Menjalankan satu skenario data; mengembalikan {fatal?, checks[], mismatches[]}
  function gradeScenario(lesson, prog, spec, label) {
    const wb = S.Workbook.fromSpec(spec);
    const before = snapshotValues(wb);
    const run = E.run(prog, wb, lesson.entry, [], { inputs: spec.inputs, answers: spec.answers, maxMs: 700 });
    if (run.error) return { label, fatal: run.error, run };
    const ex = normalizeExpect(lesson.expect(spec));
    const after = snapshotValues(wb);
    const checks = []; const expectedKeys = new Set();
    for (const grp of ex.groups) {
      const miss = [];
      for (const [key, want] of Object.entries(grp.cells)) {
        expectedKeys.add(key);
        const loc = locate(key); const sh = wb.sheet(loc.sheet);
        const got = sh ? sh.getValue(loc.r, loc.c) : null;
        if (!sameValue(got, want)) miss.push({ key, want, got });
      }
      checks.push({ label: grp.label, ok: miss.length === 0, miss });
    }
    if (ex.fmt) {
      const miss = [];
      for (const [key, want] of Object.entries(ex.fmt)) {
        const loc = locate(key); const sh = wb.sheet(loc.sheet); const cell = sh && sh.cell(loc.r, loc.c);
        for (const [prop, val] of Object.entries(want)) {
          const got = cell ? cell.fmt[prop] : undefined;
          if (!sameValue(got === false ? null : got, val === false ? null : val)) miss.push({ key, want: `${prop} = ${val === null ? '(tanpa isian)' : val}`, got: `${prop} = ${got === undefined || got === null ? '(tanpa isian)' : got}`, fmt: true });
        }
      }
      checks.push({ label: 'Format sel sesuai permintaan', ok: miss.length === 0, miss });
    }
    if (ex.formulas) {
      const miss = [];
      for (const key of Object.keys(ex.formulas)) {
        const loc = locate(key); const sh = wb.sheet(loc.sheet); const cell = sh && sh.cell(loc.r, loc.c);
        if (!cell || cell.f === null) miss.push({ key, want: 'berisi rumus (=...)', got: 'angka/teks biasa', fmt: true });
      }
      checks.push({ label: 'Sel berisi rumus hidup lewat .Formula', ok: miss.length === 0, miss });
    }
    if (ex.messages) {
      const got = run.messages.map((m) => m.text);
      const ok = got.length === ex.messages.length && got.every((t, i) => t === ex.messages[i]);
      checks.push({ label: ex.messagesLabel || 'Pesan MsgBox sesuai permintaan', ok, miss: ok ? [] : [{ key: 'MsgBox', want: ex.messages.join(' ⏎ ') || '(tidak ada pesan)', got: got.join(' ⏎ ') || '(tidak ada pesan)', fmt: true }] });
    }
    // sel yang berubah tanpa diminta
    const stray = [];
    for (const key of new Set([...before.keys(), ...after.keys()])) {
      if (expectedKeys.has(key) || inFree(key, ex.free)) continue;
      if (ex.fmt && Object.keys(ex.fmt).some((k) => k === key)) continue;
      if (!sameValue(before.get(key), after.get(key))) stray.push({ key, want: 'tidak berubah', got: showVal(after.get(key)), fmt: true });
    }
    if (stray.length) checks.push({ label: 'Tidak mengubah sel lain yang tidak diminta', ok: false, miss: stray });
    return { label, checks, run };
  }

  function gradeFunctions(lesson, prog) {
    const miss = []; let fatal = null;
    for (const [args, want] of lesson.fn.cases) {
      const wb = S.Workbook.fromSpec(lesson.data(mulberry32(1), true));
      const run = E.run(prog, wb, lesson.entry, args, {});
      if (run.error) { fatal = run.error; break; }
      if (!sameValue(run.returned, want)) miss.push({ key: `${lesson.entry}(${args.map((a) => (typeof a === 'number' ? String(a).replace('.', ',') : a)).join('; ')})`, want, got: run.returned, fmt: false });
    }
    return { fatal, miss };
  }

  function friendlyError(err) {
    if (!err) return null;
    const where = err.line ? ` (baris ${err.line})` : '';
    if (err.kind === 'syntax') return { title: 'Kesalahan penulisan kode', text: `${err.message}${where}` };
    const num = err.number ? ` · Run-time error ${err.number}` : '';
    return { title: `${err.title}${num}`, text: `${err.message}${where}` };
  }

  // grade -> { ok, stage, headline, error, checks[], uses[], dataset }
  function gradeCore(lesson, code) {
    let prog;
    try { prog = E.parse(code); } catch (e) {
      if (e instanceof E.VBAError) return { ok: false, stage: 'syntax', headline: 'Kode belum bisa dibaca VBA.', error: friendlyError(e), checks: [], uses: [] };
      throw e;
    }
    if (!prog.procs.has(lesson.entry.toLowerCase())) {
      return { ok: false, stage: 'missing', headline: `Prosedur ${lesson.entry} tidak ditemukan.`, error: { title: 'Nama prosedur', text: `Gunakan nama yang persis sama: ${lesson.entry} (periksa ejaan).` }, checks: [], uses: [] };
    }
    const stripped = stripCode(code);
    const uses = (lesson.uses || []).map((u) => ({ label: u.label, ok: u.re.test(stripped) }))
      .concat((lesson.forbid || []).map((u) => ({ label: `Hindari: ${u.label}`, ok: !u.re.test(stripped) })));

    if (lesson.fn) {
      const r = gradeFunctions(lesson, prog);
      if (r.fatal) return { ok: false, stage: 'runtime', headline: 'Kode berhenti karena error saat dijalankan.', error: friendlyError(r.fatal), checks: [], uses };
      const checks = [{ label: `${lesson.entry} mengembalikan nilai yang benar untuk ${lesson.fn.cases.length} kasus uji`, ok: r.miss.length === 0, miss: r.miss }];
      const okAll = r.miss.length === 0 && uses.every((u) => u.ok);
      return { ok: okAll, stage: r.miss.length ? 'wrong' : (okAll ? 'ok' : 'constructs'), headline: okAll ? 'Benar!' : (r.miss.length ? 'Ada hasil yang belum sesuai.' : 'Hasil sudah benar, tetapi tugas meminta konsep tertentu.'), checks, uses, dataset: null };
    }

    const scenarios = [{ label: 'data contoh', spec: lesson.data(mulberry32(7), true) }]
      .concat(HIDDEN_SEEDS.map((sd, i) => ({ label: `data uji tersembunyi ${i + 1}`, spec: lesson.data(mulberry32(sd), false) })));
    let firstFail = null; let merged = null;
    for (const sc of scenarios) {
      const res = gradeScenario(lesson, prog, sc.spec, sc.label);
      if (res.fatal) return { ok: false, stage: 'runtime', headline: 'Kode berhenti karena error saat dijalankan.', error: friendlyError(res.fatal), checks: [], uses, dataset: sc.label };
      const failed = res.checks.some((c) => !c.ok);
      if (!merged) merged = res;
      if (failed && !firstFail) firstFail = res;
    }
    const shown = firstFail || merged;
    const hasFail = !!firstFail;
    const stage = hasFail ? 'wrong' : (uses.every((u) => u.ok) ? 'ok' : 'constructs');
    return {
      ok: stage === 'ok', stage,
      headline: stage === 'ok' ? 'Benar!' : stage === 'wrong' ? (firstFail.label === 'data contoh' ? 'Hasilnya belum sesuai.' : 'Benar pada data contoh, tetapi gagal pada data uji lain — kode belum cukup umum.') : 'Hasil sudah benar, tetapi tugas meminta konsep tertentu.',
      checks: shown.checks, uses, dataset: hasFail ? firstFail.label : null, hiddenTested: scenarios.length - 1,
    };
  }

  // Umpan balik miskonsepsi: pola kesalahan khas yang dikenali dari teks kode (tanpa komentar/string).
  function grade(lesson, code) {
    const res = gradeCore(lesson, code);
    if (!res.ok && lesson.misconceptions && lesson.misconceptions.length) {
      const stripped = stripCode(code);
      const hit = lesson.misconceptions.filter((m) => (m.missing ? !m.re.test(stripped) : m.re.test(stripped))).slice(0, 2);
      res.tips = hit.map((m) => m.text); res.tipIds = hit.map((m) => m.id);
    } else { res.tips = []; res.tipIds = []; }
    return res;
  }

  // Latihan susun-baris (Parsons): `chosen` = indeks baris (dari lesson.parsons.lines) menurut urutan pilihan pelajar.
  function parsonsCode(lesson, chosen) { return chosen.map((i) => lesson.parsons.lines[i].t).join('\n'); }
  function gradeParsons(lesson, chosen) {
    const picked = chosen.map((i) => lesson.parsons.lines[i]);
    const res = grade(lesson, parsonsCode(lesson, chosen));
    const distractors = picked.filter((l) => l.d).length;
    if (distractors) { res.ok = false; res.stage = 'wrong'; res.headline = `${distractors} baris yang dipakai sebenarnya baris pengecoh (tidak diperlukan).`; }
    return res;
  }

  // Jalankan untuk didemonstrasikan (tanpa penilaian): kembalikan workbook hasil + keluaran
  function runDemo(lesson, code, opts) {
    const prog = E.parse(code);
    const spec = lesson.data(mulberry32(7), true);
    const wb = S.Workbook.fromSpec(spec);
    const initial = wb.snapshot();
    const entry = opts && opts.entry ? opts.entry : lesson.entry;
    const res = E.run(prog, wb, entry, [], { trace: !!(opts && opts.trace), inputs: opts && opts.useSpecInputs === false ? [] : spec.inputs, promptFn: opts && opts.promptFn });
    return { wb, spec, initial, res, prog };
  }

  g.VBAGrader = { grade, gradeParsons, parsonsCode, runDemo, mulberry32, friendlyError, stripCode };
})(typeof globalThis !== 'undefined' ? globalThis : this);
