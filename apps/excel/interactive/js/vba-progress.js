/* vba-progress.js — penyimpanan progres, migrasi, ekspor/impor, ulangan berjarak, rekap kelas, tautan dalam.
 * Logika murni (tanpa DOM) agar bisa diuji di Node. Menempel ke globalThis.VBAProgress. */
(function (g) {
  'use strict';
  const STORE_KEY = 'bls.excel.vba.v1';
  const VERSION = 2;
  const DAY = 86400000;
  const INTERVALS_DAYS = [1, 3, 7, 16, 35];
  const LIMITS = { draft: 20000, total: 600000, name: 60 };

  const num = (v, d) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
  function emptyStore(firstId) { return { v: VERSION, current: firstId || null, lessons: {}, drafts: {}, review: {}, placement: null, profile: { name: '' } }; }

  // Migrasi v1 -> v2: v1 hanya punya {current, lessons, drafts}. Id pelajaran tidak pernah berubah.
  function migrate(raw, firstId) {
    if (!raw || typeof raw !== 'object' || typeof raw.lessons !== 'object' || raw.lessons === null) return emptyStore(firstId);
    const s = emptyStore(firstId);
    s.current = typeof raw.current === 'string' ? raw.current : s.current;
    for (const [id, r] of Object.entries(raw.lessons)) {
      if (!r || typeof r !== 'object') continue;
      s.lessons[id] = { done: !!r.done, score: num(r.score, 0), wrong: Math.max(0, num(r.wrong, 0)), hints: Math.min(3, Math.max(0, num(r.hints, 0))), solution: !!r.solution, quiz: !!r.quiz, ...(typeof r.code === 'string' ? { code: r.code.slice(0, LIMITS.draft) } : {}), ...(typeof r.doneAt === 'number' ? { doneAt: r.doneAt } : {}) };
    }
    for (const [id, c] of Object.entries(raw.drafts || {})) if (typeof c === 'string') s.drafts[id] = c.slice(0, LIMITS.draft);
    for (const [id, r] of Object.entries(raw.review || {})) if (r && typeof r === 'object') s.review[id] = { step: Math.min(INTERVALS_DAYS.length - 1, Math.max(0, num(r.step, 0))), due: num(r.due, 0) };
    if (raw.placement && typeof raw.placement === 'object') s.placement = { level: num(raw.placement.level, 1), lessonId: String(raw.placement.lessonId || ''), at: num(raw.placement.at, 0) };
    if (raw.profile && typeof raw.profile.name === 'string') s.profile.name = raw.profile.name.slice(0, LIMITS.name);
    return s;
  }

  function exportJson(store, now) { return JSON.stringify({ format: 'bls-vba-progress', version: VERSION, exportedAt: num(now, Date.now()), store }, null, 2); }
  function importJson(text, firstId) {
    if (typeof text !== 'string' || text.length > LIMITS.total) return { ok: false, error: 'Berkas terlalu besar atau bukan teks.' };
    let obj; try { obj = JSON.parse(text); } catch (e) { return { ok: false, error: 'Berkas bukan JSON yang valid.' }; }
    if (!obj || obj.format !== 'bls-vba-progress' || !obj.store) return { ok: false, error: 'Berkas ini bukan ekspor progres VBA (format tidak dikenal).' };
    if (num(obj.version, 0) > VERSION) return { ok: false, error: 'Berkas dibuat oleh versi yang lebih baru. Perbarui aplikasi lebih dulu.' };
    return { ok: true, store: migrate(obj.store, firstId) };
  }
  // Gabung: hasil terbaik per pelajaran, draf terbaru milik "a" dipertahankan.
  function mergeStores(a, b) {
    const out = migrate(a); const o = migrate(b);
    for (const [id, r] of Object.entries(o.lessons)) {
      const m = out.lessons[id];
      if (!m) { out.lessons[id] = r; continue; }
      m.done = m.done || r.done; m.score = Math.max(m.score, r.score); m.wrong = Math.max(m.wrong, r.wrong); m.hints = Math.max(m.hints, r.hints); m.quiz = m.quiz || r.quiz; m.solution = m.solution || r.solution;
    }
    for (const [id, c] of Object.entries(o.drafts)) if (!(id in out.drafts)) out.drafts[id] = c;
    for (const [id, r] of Object.entries(o.review)) if (!(id in out.review)) out.review[id] = r;
    return out;
  }

  // ---- ulangan berjarak ----
  function scheduleReview(store, id, correct, now) {
    const r = store.review[id] || { step: 0, due: 0 };
    r.step = correct ? Math.min(INTERVALS_DAYS.length - 1, (store.review[id] ? r.step + 1 : 0)) : 0;
    r.due = now + (correct ? INTERVALS_DAYS[r.step] : 1) * DAY;
    store.review[id] = r; return r;
  }
  function startReview(store, id, now) { if (!store.review[id]) store.review[id] = { step: 0, due: now + DAY }; }
  function dueReviews(store, lessons, now) {
    const ids = new Set(lessons.map((l) => l.id));
    return Object.entries(store.review).filter(([id, r]) => ids.has(id) && store.lessons[id] && store.lessons[id].done && r.due <= now).sort((x, y) => x[1].due - y[1].due).map(([id]) => id);
  }

  // ---- rekap kelas ----
  function recapRows(store, lessons) {
    return lessons.map((l) => { const r = store.lessons[l.id] || {}; return { id: l.id, level: l.level, judul: l.title, selesai: !!r.done, skor: r.done ? num(r.score, 0) : 0, salah: num(r.wrong, 0), petunjuk: num(r.hints, 0), solusiDilihat: !!r.solution, kuisBenar: !!r.quiz }; });
  }
  const csvCell = (v) => { let s = String(v); if (/^[=+\-@]/.test(s)) s = `'${s}`; return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  function recapCsv(store, lessons, now) {
    const rows = recapRows(store, lessons);
    const head = ['id', 'level', 'judul', 'selesai', 'skor', 'percobaan_salah', 'petunjuk_dipakai', 'solusi_dilihat', 'kuis_benar'];
    const safeName = (store.profile && store.profile.name ? store.profile.name : '(kosong)').replace(/^([=+\-@])/, "'$1");
    const lines = [[`# Rekap VBA Interaktif`, `nama=${safeName}`, `dibuat=${new Date(num(now, Date.now())).toISOString()}`].map(csvCell).join(',')];
    lines.push(head.join(','));
    for (const r of rows) lines.push([r.id, r.level, r.judul, r.selesai ? 'ya' : 'tidak', r.skor, r.salah, r.petunjuk, r.solusiDilihat ? 'ya' : 'tidak', r.kuisBenar ? 'ya' : 'tidak'].map(csvCell).join(','));
    const done = rows.filter((r) => r.selesai).length; const pts = rows.reduce((s, r) => s + r.skor, 0);
    lines.push(['# ringkasan', `selesai=${done}/${rows.length}`, `total_skor=${pts}`].map(csvCell).join(','));
    return `${lines.join('\n')}\n`;
  }

  // ---- tautan dalam: ?lesson=<id> atau #lesson=<id> ----
  function parseDeepLink(search, hash, lessons) {
    const ids = new Set(lessons.map((l) => l.id));
    const pick = (str) => { const m = /(?:^|[?&#])lesson=([a-z0-9-]+)/i.exec(str || ''); return m && ids.has(m[1]) ? m[1] : null; };
    return pick(search) || pick(hash);
  }

  g.VBAProgress = { STORE_KEY, VERSION, INTERVALS_DAYS, DAY, LIMITS, emptyStore, migrate, exportJson, importJson, mergeStores, scheduleReview, startReview, dueReviews, recapRows, recapCsv, parseDeepLink };
})(typeof globalThis !== 'undefined' ? globalThis : this);
