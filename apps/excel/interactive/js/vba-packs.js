/* vba-packs.js — paket pelajaran buatan pengajar: validasi, pembuatan dari kode solusi, impor/ekspor JSON, pendaftaran ke kurikulum.
 * Logika murni (tanpa DOM). Menempel ke globalThis.VBAPacks. Berkas paket TIDAK boleh membawa pola regex atau kode yang dijalankan
 * selain kode VBA siswa/solusi (yang berjalan di simulator aman): konsep wajib dipilih dari daftar putih `requires`. */
(function (g) {
  'use strict';
  const S = g.VBASheet; const E = g.VBAEngine;
  const STORE_KEY = 'bls.excel.vba.packs.v1';
  const FORMAT = 'bls-vba-pack';
  const LEVEL_ID = 8;
  const LIM = { json: 400000, lessons: 40, cases: 8, rows: 200, cols: 30, text: 5000, title: 120, code: 12000, hints: 3 };
  const REQUIRES = {
    For: { label: 'Memakai perulangan For', re: /\bfor\b[^\n]*\bto\b|\bfor\s+each\b/i },
    Do: { label: 'Memakai Do While / Do Until', re: /\bdo\s+(while|until)\b/i },
    If: { label: 'Memakai If … Then', re: /\bif\b[^\n]*\bthen\b/i },
    SelectCase: { label: 'Memakai Select Case', re: /\bselect\s+case\b/i },
    Function: { label: 'Membuat Function', re: /\bfunction\s+\w+/i },
    With: { label: 'Memakai With … End With', re: /\bwith\b/i },
    WorksheetFunction: { label: 'Memakai WorksheetFunction', re: /worksheetfunction\./i },
    Dictionary: { label: 'Memakai Dictionary', re: /createobject\s*\(|new\s+scripting\.dictionary/i },
    Const: { label: 'Memakai konstanta (Const)', re: /\bconst\b/i },
    ErrorHandler: { label: 'Memakai penanganan galat', re: /\bon\s+error\b/i },
  };
  const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
  const str = (v, max) => typeof v === 'string' && v.length <= max;

  function validateSheets(sheets, where, errs) {
    if (!isObj(sheets) || !Object.keys(sheets).length) { errs.push(`${where}: sheets kosong`); return; }
    for (const [name, rows] of Object.entries(sheets)) {
      if (!/^[A-Za-z0-9 _-]{1,31}$/.test(name)) errs.push(`${where}: nama lembar "${name}" tidak valid (maks 31 karakter huruf/angka/spasi/_/-)`);
      if (!Array.isArray(rows) || rows.length > LIM.rows) { errs.push(`${where}: lembar "${name}" harus larik baris (maks ${LIM.rows})`); continue; }
      rows.forEach((r, i) => { if (!Array.isArray(r) || r.length > LIM.cols) errs.push(`${where}: baris ${i + 1} lembar "${name}" tidak valid (maks ${LIM.cols} kolom)`); else r.forEach((v) => { if (!(v === null || typeof v === 'number' || (typeof v === 'string' && v.length <= 300) || (isObj(v) && typeof v.date === 'string'))) errs.push(`${where}: sel dengan tipe tidak didukung di baris ${i + 1}`); }); });
    }
  }
  function validatePack(p) {
    const errs = [];
    if (!isObj(p) || p.format !== FORMAT) return { ok: false, errors: ['Berkas ini bukan paket pelajaran VBA (format tidak dikenal).'] };
    if (p.version !== 1) errs.push('version harus 1');
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.id || '') || p.id.length > 40) errs.push('id paket harus slug (huruf kecil, angka, strip; maks 40)');
    if (!str(p.title, LIM.title) || !p.title) errs.push('title paket wajib (maks 120 karakter)');
    if (p.author !== undefined && !str(p.author, LIM.title)) errs.push('author tidak valid');
    if (!Array.isArray(p.lessons) || !p.lessons.length || p.lessons.length > LIM.lessons) errs.push(`lessons harus 1–${LIM.lessons} item`);
    const seen = new Set();
    (Array.isArray(p.lessons) ? p.lessons : []).forEach((l, i) => {
      const w = `pelajaran #${i + 1}`;
      if (!isObj(l)) { errs.push(`${w}: bukan objek`); return; }
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(l.id || '') || l.id.length > 40) errs.push(`${w}: id harus slug`); else if (seen.has(l.id)) errs.push(`${w}: id ganda`); else seen.add(l.id);
      for (const k of ['title', 'task']) if (!str(l[k], k === 'task' ? LIM.text : LIM.title) || !l[k]) errs.push(`${w}: ${k} wajib`);
      if (!/^[A-Za-z_][A-Za-z0-9_]{0,40}$/.test(l.entry || '')) errs.push(`${w}: entry harus nama prosedur VBA`);
      if (!str(l.starter, LIM.code) || !l.starter) errs.push(`${w}: starter wajib`);
      if (l.solution !== undefined && !str(l.solution, LIM.code)) errs.push(`${w}: solution terlalu panjang`);
      if (l.hints !== undefined && (!Array.isArray(l.hints) || l.hints.length > LIM.hints || l.hints.some((h) => !str(h, 500)))) errs.push(`${w}: hints maks ${LIM.hints} teks`);
      if (l.requires !== undefined && (!Array.isArray(l.requires) || l.requires.some((r) => !REQUIRES[r]))) errs.push(`${w}: requires hanya boleh: ${Object.keys(REQUIRES).join(', ')}`);
      if (l.intro !== undefined && !str(l.intro, LIM.text)) errs.push(`${w}: intro terlalu panjang`);
      if (!Array.isArray(l.cases) || !l.cases.length || l.cases.length > LIM.cases) { errs.push(`${w}: cases harus 1–${LIM.cases} skenario data`); return; }
      l.cases.forEach((c, j) => {
        const cw = `${w}, skenario ${j + 1}`;
        validateSheets(c.sheets, cw, errs);
        if (!isObj(c.expect)) { errs.push(`${cw}: expect wajib`); return; }
        if (c.expect.cells !== undefined && !isObj(c.expect.cells)) errs.push(`${cw}: expect.cells harus objek`);
        for (const [k, v] of Object.entries(c.expect.cells || {})) { if (!/^[A-Za-z0-9 _-]+![A-Z]{1,3}\d+$/.test(k)) errs.push(`${cw}: alamat "${k}" tidak valid (Lembar!A1)`); if (!(v === null || typeof v === 'number' || typeof v === 'string')) errs.push(`${cw}: nilai ${k} tidak valid`); }
        if (c.expect.messages !== undefined && (!Array.isArray(c.expect.messages) || c.expect.messages.some((m) => typeof m !== 'string'))) errs.push(`${cw}: expect.messages harus larik teks`);
        if (c.inputs !== undefined && (!Array.isArray(c.inputs) || c.inputs.some((m) => typeof m !== 'string'))) errs.push(`${cw}: inputs harus larik teks`);
      });
    });
    if (JSON.stringify(p).length > LIM.json) errs.push('paket terlalu besar');
    return { ok: !errs.length, errors: errs };
  }

  // Mengubah satu pelajaran paket menjadi objek pelajaran yang dipahami penilai.
  function lessonFromPack(pl, pack) {
    const cases = pl.cases;
    const les = {
      id: `pk-${pack.id}-${pl.id}`, level: LEVEL_ID, kind: 'code', title: pl.title, topic: pack.title, minutes: Math.max(1, Math.round(pl.minutes) || 10), caseStudy: false,
      learn: pl.intro ? [['p', pl.intro]] : [['p', `Latihan dari paket "${pack.title}"${pack.author ? ` oleh ${pack.author}` : ''}.`]],
      task: pl.task, entry: pl.entry, starter: pl.starter, hints: (pl.hints || []).slice(0, 3), solution: pl.solution || '', quiz: null,
      uses: (pl.requires || []).map((r) => ({ label: REQUIRES[r].label, re: REQUIRES[r].re })),
      pack: { id: pack.id, title: pack.title, author: pack.author || '' },
      data: (rng, vis) => {
        const idx = vis || cases.length === 1 ? 0 : 1 + Math.floor(rng() * (cases.length - 1));
        const c = cases[idx]; const spec = JSON.parse(JSON.stringify({ sheets: c.sheets, active: c.active })); spec.__case = idx; if (c.inputs) spec.inputs = c.inputs.slice(); return spec;
      },
      expect: (spec) => { const c = cases[spec.__case || 0]; return { cells: c.expect.cells || {}, ...(c.expect.messages ? { messages: c.expect.messages } : {}) }; },
    };
    return les;
  }

  // ---- pembuatan skenario dari kode solusi: jalankan solusi di simulator dan catat sel yang berubah + pesan ----
  function runSolution(sheets, active, solution, entry, inputs) {
    const wb = S.Workbook.fromSpec({ sheets, active });
    const before = new Map();
    for (const sh of wb.sheets) for (const [k, cell] of sh.cells) before.set(`${sh.name}!${S.addr(Math.floor(k / 20000), k % 20000)}`, sh.getValue(Math.floor(k / 20000), k % 20000));
    const r = E.run(E.parse(solution), wb, entry, [], { inputs: inputs || [], maxMs: 1500 });
    if (r.error) return { error: r.error };
    const cells = {};
    for (const sh of wb.sheets) for (const [k, cell] of sh.cells) {
      const row = Math.floor(k / 20000); const col = k % 20000; const key = `${sh.name}!${S.addr(row, col)}`;
      const v = sh.getValue(row, col);
      if (v === null || v === undefined) continue;
      const b = before.get(key);
      if (!before.has(key) || b !== v) cells[key] = v instanceof E.VBDate ? v.serial : v;
    }
    const messages = r.messages.map((m) => m.text);
    return { cells, messages };
  }
  function buildCase(sheets, active, solution, entry, inputs) {
    const res = runSolution(sheets, active, solution, entry, inputs);
    if (res.error) return { error: res.error };
    return { case: { sheets, ...(active ? { active } : {}), ...(inputs && inputs.length ? { inputs } : {}), expect: { cells: res.cells, ...(res.messages.length ? { messages: res.messages } : {}) } } };
  }

  // TSV (tempel dari Excel) -> larik baris. Angka gaya Indonesia dikenali; sel berawalan "=" dipertahankan sebagai rumus.
  function parseTsv(text) {
    const rows = String(text).replace(/\r/g, '').split('\n');
    while (rows.length && rows[rows.length - 1] === '') rows.pop();
    return rows.map((line) => line.split('\t').map((c) => {
      const t = c.trim(); if (t === '') return null;
      if ((/^-?\d{1,3}(?:\.\d{3})+(?:,\d+)?$/.test(t) || /^-?\d+(?:[.,]\d+)?$/.test(t)) && !/^0\d/.test(t)) { const n = S.parseNumber(t); if (!Number.isNaN(n)) return n; }
      return t;
    }));
  }

  function toJson(pack) { return JSON.stringify(pack, null, 2); }
  function fromJson(text) {
    if (typeof text !== 'string' || text.length > LIM.json) return { ok: false, errors: ['Berkas terlalu besar atau bukan teks.'] };
    let obj; try { obj = JSON.parse(text); } catch (e) { return { ok: false, errors: ['Berkas bukan JSON yang valid.'] }; }
    const v = validatePack(obj); return v.ok ? { ok: true, pack: obj } : { ok: false, errors: v.errors };
  }

  // Pendaftaran runtime: pelajaran paket masuk ke VBALessons.LESSONS (level 8). Mengganti paket dengan id yang sama.
  function register(pack, L) {
    L = L || g.VBALessons;
    unregister(pack.id, L);
    const made = pack.lessons.map((pl) => lessonFromPack(pl, pack));
    made.forEach((m) => L.LESSONS.push(m));
    return made.map((m) => m.id);
  }
  function unregister(packId, L) {
    L = L || g.VBALessons;
    for (let i = L.LESSONS.length - 1; i >= 0; i--) if (L.LESSONS[i].pack && L.LESSONS[i].pack.id === packId) L.LESSONS.splice(i, 1);
  }
  function loadStored(storage) { try { const raw = storage.getItem(STORE_KEY); const arr = raw ? JSON.parse(raw) : []; return Array.isArray(arr) ? arr.filter((p) => validatePack(p).ok) : []; } catch (e) { return []; } }
  function saveStored(storage, packs) { try { storage.setItem(STORE_KEY, JSON.stringify(packs)); return true; } catch (e) { return false; } }

  g.VBAPacks = { STORE_KEY, FORMAT, LEVEL_ID, LIM, REQUIRES, validatePack, lessonFromPack, buildCase, runSolution, parseTsv, toJson, fromJson, register, unregister, loadStored, saveStored };
})(typeof globalThis !== 'undefined' ? globalThis : this);
