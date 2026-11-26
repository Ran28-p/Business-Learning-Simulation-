/* app.js — inti antarmuka Belajar VBA Interaktif.
 * Menghubungkan kurikulum, simulator, dan penilai ke halaman: buku kerja hidup, editor (CodeMirror 6), eksekusi, penilaian,
 * jenis latihan (kode/debug/refaktor/prediksi/susun-baris), petunjuk, skor, dan navigasi.
 * Berkas pendamping: app-debug.js (debugger, Watch, Immediate) dan app-extras.js (penempatan, ulangan, paket, ekspor). */
(function () {
  'use strict';
  const S = window.VBASheet; const E = window.VBAEngine; const L = window.VBALessons; const G = window.VBAGrader;
  const P = window.VBAProgress; const K = window.VBAPacks;
  const LESSONS = L.LESSONS; const LEVELS = L.LEVELS;
  const $ = (id) => document.getElementById(id);

  // ------------------------------ util DOM ------------------------------
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    if (attrs) for (const [k, v] of Object.entries(attrs)) {
      if (v === null || v === undefined || v === false) continue;
      if (k === 'class') el.className = v; else if (k === 'text') el.textContent = v; else if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else el.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat()) if (kid !== null && kid !== undefined && kid !== false) el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
    return el;
  }
  const clear = (el) => { while (el.firstChild) el.removeChild(el.firstChild); };
  const reduceMotion = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const bring = (el, block) => { if (el && typeof el.scrollIntoView === 'function') el.scrollIntoView({ block: block || 'nearest', behavior: reduceMotion() ? 'auto' : 'smooth' }); };
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const ask = (msg, okText) => (window.BLSDialog ? window.BLSDialog.confirm(msg, { okText: okText || 'Ya', cancelText: 'Batal', danger: true }) : Promise.resolve(window.confirm(msg)));

  // ------------------------------ penyimpanan ------------------------------
  function loadStore() {
    try { const raw = localStorage.getItem(P.STORE_KEY); if (raw) return P.migrate(JSON.parse(raw), LESSONS[0].id); } catch (e) { /* diabaikan */ }
    return P.emptyStore(LESSONS[0].id);
  }
  let store = null;
  let saveTimer = null;
  function saveStore(now) {
    const go = () => { try { localStorage.setItem(P.STORE_KEY, JSON.stringify(store)); } catch (e) { /* penyimpanan penuh/dimatikan */ } };
    if (now) { go(); return; }
    clearTimeout(saveTimer); saveTimer = setTimeout(go, 350);
  }
  const rec = (id) => (store.lessons[id] = store.lessons[id] || { done: false, score: 0, wrong: 0, hints: 0, solution: false, quiz: false });

  // ------------------------------ state ------------------------------
  const st = { idx: 0, initial: null, view: null, sheet: null, sel: { r: 1, c: 1 }, mode: 'initial', lastResult: null, runCtx: null, pz: null };
  const lesson = () => LESSONS[st.idx];
  const kindOf = () => lesson().kind || 'code';
  const isCodeKind = () => ['code', 'debug', 'refactor'].includes(kindOf());
  const KIND_LABEL = { code: 'Tulis kode', debug: 'Temukan bug', refactor: 'Refaktor', predict: 'Prediksi', parsons: 'Susun baris' };

  // ------------------------------ model tampilan buku kerja ------------------------------
  function viewFromWb(wb) {
    const v = { sheets: {}, order: [], active: wb.active.name };
    for (const sh of wb.sheets) {
      const cells = new Map(); let mr = 0; let mc = 0;
      for (const [k, cell] of sh.cells) {
        const r = Math.floor(k / 20000); const c = k % 20000;
        if (cell.v === null && !cell.f && !Object.keys(cell.fmt).length) continue;
        cells.set(k, sh.state(r, c)); mr = Math.max(mr, r); mc = Math.max(mc, c);
      }
      v.sheets[sh.name] = { cells, mr, mc }; v.order.push(sh.name);
    }
    return v;
  }
  function cloneView(v) {
    const o = { sheets: {}, order: v.order.slice(), active: v.active };
    for (const n of v.order) o.sheets[n] = { cells: new Map(v.sheets[n].cells), mr: v.sheets[n].mr, mc: v.sheets[n].mc };
    return o;
  }
  function applyWrites(view, writes) {
    for (const w of writes) {
      const s = view.sheets[w.sheet]; if (!s) continue;
      s.cells.set(w.r * 20000 + w.c, w.st); s.mr = Math.max(s.mr, w.r); s.mc = Math.max(s.mc, w.c);
    }
  }
  // membangun Workbook sementara dari tampilan (dipakai Watch/Immediate pada sebuah langkah)
  function workbookFromView(view) {
    const wb = new S.Workbook();
    for (const name of view.order) {
      const sh = wb.addSheet(name);
      for (const [k, s2] of view.sheets[name].cells) {
        const r = Math.floor(k / 20000); const c = k % 20000;
        if (s2.formula) sh.setFormula(r, c, s2.formula); else if (s2.v !== null && s2.v !== undefined) sh.setValue(r, c, s2.v);
        Object.keys(s2.fmt || {}).forEach((fk) => sh.setFmt(r, c, fk, s2.fmt[fk]));
      }
    }
    wb.active = wb.sheet(view.active) || wb.sheets[0]; wb.onWrite = null;
    return wb;
  }
  const sig = (s) => (s ? `${s.text}|${s.bold ? 1 : 0}|${s.italic ? 1 : 0}|${s.fill === null || s.fill === undefined ? '' : s.fill}` : '');
  const fillCss = (n) => `rgb(${n & 255}, ${(n >> 8) & 255}, ${(n >> 16) & 255})`;
  const fillIsDark = (n) => { const r = n & 255; const g = (n >> 8) & 255; const b = (n >> 16) & 255; return (0.299 * r + 0.587 * g + 0.114 * b) < 128; };

  function resetView() {
    const spec = lesson().data(G.mulberry32(7), true);
    const wb = S.Workbook.fromSpec(spec);
    st.initial = viewFromWb(wb); st.view = cloneView(st.initial);
    st.sheet = st.initial.active; st.sel = { r: 1, c: 1 }; st.mode = 'initial'; st.runCtx = null;
    renderBook();
  }

  // ------------------------------ buku kerja ------------------------------
  function renderBook() {
    const view = st.view; const NOTES = '__notes';
    const tabs = $('xlSheetTabs'); clear(tabs);
    view.order.forEach((name) => {
      tabs.append(h('button', { type: 'button', class: `xl-sheet-tab${st.sheet === name ? ' xl-sheet-tab--active' : ''}`, role: 'tab', 'aria-selected': String(st.sheet === name), 'aria-controls': 'xlSheetData', text: name, onclick: () => { st.sheet = name; renderBook(); } }));
    });
    tabs.append(h('button', { type: 'button', id: 'xlSheetMacroTab', class: `xl-sheet-tab${st.sheet === NOTES ? ' xl-sheet-tab--active' : ''}`, role: 'tab', 'aria-selected': String(st.sheet === NOTES), 'aria-controls': 'xlSheetMacro', text: 'Catatan Makro', onclick: () => { st.sheet = NOTES; renderBook(); } }));
    const showNotes = st.sheet === NOTES;
    $('xlSheetData').hidden = showNotes; $('xlSheetMacro').hidden = !showNotes;
    if (showNotes) { renderNotes(); return; }
    const sh = view.sheets[st.sheet] || view.sheets[view.order[0]];
    const base = st.initial.sheets[st.sheet];
    const cols = Math.min(12, Math.max(8, sh.mc + 1)); const rows = Math.min(26, Math.max(10, sh.mr + 2));
    const grid = $('xlDataGrid'); clear(grid);
    const head = h('tr', null, h('th', { scope: 'col', text: '' }));
    for (let c = 1; c <= cols; c++) head.append(h('th', { scope: 'col', text: S.numToCol(c) }));
    grid.append(h('thead', null, head));
    const body = h('tbody'); let changed = 0;
    for (let r = 1; r <= rows; r++) {
      const tr = h('tr', null, h('th', { scope: 'row', text: String(r) }));
      for (let c = 1; c <= cols; c++) {
        const s = sh.cells.get(r * 20000 + c);
        const td = h('td', { 'data-r': r, 'data-c': c, 'data-column': S.numToCol(c), tabindex: '-1', text: s ? s.text : '' });
        if (s) {
          if (s.num) td.classList.add('xl-num');
          if (s.bold) td.style.fontWeight = '800';
          if (s.italic) td.style.fontStyle = 'italic';
          if (s.fill !== null && s.fill !== undefined) { td.style.background = fillCss(s.fill); td.style.color = fillIsDark(s.fill) ? '#fff' : '#111'; }
        }
        if (st.mode !== 'initial' && base && sig(base.cells.get(r * 20000 + c)) !== sig(s)) { td.classList.add('xl-cell--changed'); changed++; }
        if (r === st.sel.r && c === st.sel.c) td.classList.add('xl-cell--selected');
        tr.append(td);
      }
      body.append(tr);
    }
    grid.append(body);
    updateFormulaBar();
    const badge = $('xlViewBadge');
    const dbg = window.VBAApp && window.VBAApp.debug && window.VBAApp.debug.badge ? window.VBAApp.debug.badge() : '';
    badge.textContent = st.mode === 'initial' ? 'Data awal' : st.mode === 'trace' ? dbg : 'Hasil setelah makro dijalankan';
    badge.className = `xl-badge${st.mode === 'initial' ? '' : ' xl-badge--live'}`;
    $('xlRestoreData').hidden = st.mode === 'initial';
    $('xlLegend').textContent = st.mode === 'initial' ? 'Klik sel untuk melihat isinya. Jalankan makro untuk melihat sel berubah.' : (changed ? `${changed} sel pada lembar ini berubah (diberi garis tepi hijau).` : 'Tidak ada sel yang berubah pada lembar ini.');
  }
  function updateFormulaBar() {
    const sh = st.view.sheets[st.sheet]; if (!sh) return;
    const s = sh.cells.get(st.sel.r * 20000 + st.sel.c);
    $('xlFxName').textContent = S.addr(st.sel.r, st.sel.c);
    $('xlFxValue').textContent = s ? (s.formula || s.text) : '';
  }
  function renderNotes() {
    const box = $('xlSheetMacro'); clear(box);
    box.append(h('div', { class: 'xl-macro-note' },
      h('strong', null, 'Tentang simulator VBA ini'),
      h('p', null, 'Kode Anda dijalankan oleh penerjemah VBA mini di browser — tanpa Excel dan tanpa mengirim data ke server. Hasilnya meniru perilaku VBA asli (termasuk pesan error), tetapi hanya mencakup subset bahasa yang dipakai dalam latihan.'),
      h('p', null, 'Didukung: Sub/Function, Dim/Const/ReDim/Static, Type/Enum, If/Select Case, For/For Each/Do/While, With, GoTo, On Error (Resume Next / GoTo), MsgBox/InputBox/Debug.Print, Range/Cells/Worksheets, End(xlUp), Offset/Resize/CurrentRegion/Find/Sort/Copy/Delete/Insert, larik 1D dan N-dimensi, Date/DateAdd/DateDiff, Dictionary/Collection, WorksheetFunction, dan fungsi teks/angka umum.'),
      h('p', null, 'Belum didukung: jam/waktu (Now, Time), UserForm, objek eksternal selain Scripting.Dictionary, AutoFilter, SpecialCells, Union, PivotTable, dan operasi berkas.'),
      h('p', null, 'Pengaturan regional: simulator memakai gaya Indonesia — koma sebagai pemisah desimal, tanggal dd/mm/yyyy, nama bulan Indonesia. Pada Excel asli, hasilnya mengikuti pengaturan regional komputer Anda.'),
      h('p', null, 'Untuk memakai makro di Excel desktop: simpan berkas sebagai .xlsm, aktifkan tab Developer, tekan Alt+F11, sisipkan Module (atau impor berkas .bas dari tombol "Unduh .bas"), lalu jalankan dengan F5. Selalu coba pada salinan berkas.')));
  }

  // ------------------------------ editor ------------------------------
  const App = window.VBAApp = { $, h, clear, bring, esc, ask, S, E, L, G, P, K, st, lesson, kindOf, isCodeKind, rec, viewFromWb, cloneView, applyWrites, workbookFromView, renderBook, resetView, editor: null };
  Object.defineProperty(App, 'store', { get: () => store, set: (v) => { store = v; } });
  App.saveStore = saveStore; App.LESSONS = LESSONS; App.LEVELS = LEVELS;

  function lintSource(code) {
    const out = [];
    if (!code.trim()) return out;
    let err = null; try { err = E.analyze(code); } catch (e) { err = null; }
    if (err) out.push({ line: err.line || 1, message: `${err.title}: ${err.message}`, severity: 'error' });
    else if (lesson().level >= 2 && !/^\s*option\s+explicit\b/im.test(code)) out.push({ line: 1, message: 'Disarankan menulis Option Explicit di baris pertama agar salah ketik nama variabel langsung ketahuan.', severity: 'info' });
    return out;
  }
  function makeEditor() {
    App.editor = window.VBAEditor.create($('xlCodeHost'), {
      doc: '', label: 'Kode makro VBA', describedBy: 'xlCodeHint', tooltipParent: document.querySelector('.xl-shell'),
      lint: lintSource,
      onChange: (text) => {
        if (App._loading) return;
        if (App.debug && App.debug.isActive()) App.debug.exit();
        App.editor.markLine(0);
        if (isCodeKind()) { store.drafts[lesson().id] = text; saveStore(); }
      },
      onRun: () => runCode(false),
      onBreakpoints: () => { if (App.debug && App.debug.isActive()) App.debug.refresh(); },
    });
  }
  function setCode(code) { App._loading = true; try { App.editor.setValue(code); } finally { App._loading = false; } }
  App.setCode = (code) => { App.editor.setValue(code); };
  App.getCode = () => App.editor.getValue();
  const markLine = (line, kind) => App.editor.markLine(line, kind);
  App.markLine = markLine;

  // ------------------------------ keluaran ------------------------------
  function renderOutput(box, res, errInfo, extra) {
    clear(box);
    const parts = [];
    if (res && res.messages && res.messages.length) {
      parts.push(h('div', { class: 'xl-out-block' }, h('strong', null, 'Kotak pesan (MsgBox)'),
        res.messages.map((m) => h('div', { class: 'xl-msgbox' }, h('div', { class: 'xl-msgbox__title', text: m.title }), h('div', { class: 'xl-msgbox__text', text: m.text }), h('div', { class: 'xl-msgbox__btn', text: (m.buttons & 15) === 4 ? 'Yes   No' : (m.buttons & 15) === 1 ? 'OK   Cancel' : 'OK' })))));
    }
    if (res && res.immediate && res.immediate.length) parts.push(h('div', { class: 'xl-out-block' }, h('strong', null, 'Jendela Immediate (Debug.Print)'), h('pre', { class: 'xl-imm', text: res.immediate.join('\n') })));
    if (extra) parts.push(extra);
    if (errInfo) parts.push(h('div', { class: 'xl-error' }, h('strong', null, errInfo.title), h('span', null, errInfo.text)));
    if (!parts.length) parts.push(h('div', { class: 'xl-out-block' }, 'Makro selesai dijalankan tanpa menampilkan pesan. Lihat Buku Kerja untuk perubahan pada sel.'));
    parts.forEach((p) => box.append(p));
    box.hidden = false;
  }
  function setFeedback(text, kind) { const f = $('xlFeedback'); f.textContent = text; f.className = `xl-feedback${kind ? ` xl-feedback--${kind}` : ''}`; }
  App.renderOutput = renderOutput; App.setFeedback = setFeedback;

  // ------------------------------ menjalankan kode ------------------------------
  function promptFn(q, d) { try { return window.prompt(q, d === undefined ? '' : String(d)); } catch (e) { return ''; } }
  function execute(code, entry, trace, quiet) {
    try {
      const out = G.runDemo(lesson(), code, { entry, trace, useSpecInputs: !!quiet, promptFn });
      return { res: out.res, wb: out.wb, prog: out.prog, err: out.res.error ? G.friendlyError(out.res.error) : null, line: out.res.error ? out.res.error.line : null };
    } catch (e) {
      if (e instanceof E.VBAError) return { res: { messages: [], immediate: [] }, wb: null, prog: null, err: G.friendlyError(e), line: e.line };
      throw e;
    }
  }
  App.execute = execute;
  function showResultView(out) {
    if (!out.wb) return;
    st.view = viewFromWb(out.wb); st.mode = 'result'; st.runCtx = { prog: out.prog, wb: out.wb };
    if (!st.view.sheets[st.sheet]) st.sheet = st.view.active;
    renderBook();
  }
  App.showResultView = showResultView;
  function showVal(v) {
    if (v === null || v === undefined) return '(kosong)';
    if (v instanceof E.VBDate) return S.formatDate(v.serial, 'dd/mm/yyyy');
    if (typeof v === 'number') return S.numStr(v);
    return String(v);
  }
  function runFunctionLesson(code) {
    let prog;
    try { prog = E.parse(code); } catch (e) { if (e instanceof E.VBAError) return { err: G.friendlyError(e), line: e.line }; throw e; }
    const rows = [];
    for (const [args] of lesson().fn.cases.slice(0, 6)) {
      const wb = S.Workbook.fromSpec(lesson().data(G.mulberry32(7), true));
      const r = E.run(prog, wb, lesson().entry, args, {});
      const call = `${lesson().entry}(${args.map((a) => S.numStr(a)).join('; ')})`;
      if (r.error) return { err: G.friendlyError(r.error), line: r.error.line };
      rows.push([call, showVal(r.returned)]);
    }
    return { rows };
  }
  function runCode(trace) {
    if (App.debug && App.debug.isActive()) App.debug.exit(true);
    const code = App.getCode(); const les = lesson();
    markLine(0);
    if (!code.trim()) { setFeedback('Editor masih kosong — tulis kode dulu.', 'error'); return; }
    if (les.fn) {
      const r = runFunctionLesson(code);
      if (r.err) { renderOutput($('xlOutput'), null, r.err); markLine(r.line, 'error'); setFeedback('Ada error — lihat pesan di bawah.', 'error'); return; }
      const tbl = h('table', { class: 'xl-mini' }, h('thead', null, h('tr', null, h('th', { text: 'Panggilan' }), h('th', { text: 'Hasil' }))), h('tbody', null, r.rows.map((x) => h('tr', null, h('td', { text: x[0] }), h('td', { text: x[1] })))));
      renderOutput($('xlOutput'), null, null, h('div', { class: 'xl-out-block' }, h('strong', null, 'Uji cepat fungsi'), tbl));
      setFeedback('Fungsi berjalan. Tekan "Periksa jawaban" untuk uji lengkap.', 'success');
      return;
    }
    if (trace) { App.debug.start(code); return; }
    const out = execute(code, les.entry, false);
    renderOutput($('xlOutput'), out.res, out.err);
    showResultView(out);
    if (out.err) { markLine(out.line, 'error'); setFeedback(`Error pada baris ${out.line || '?'} — makro berhenti di sana.`, 'error'); } else setFeedback('Makro selesai. Perubahan pada sel ditandai di Buku Kerja.', 'success');
    bring($('xlOutput'));
  }
  App.runCode = runCode;

  // ------------------------------ penilaian ------------------------------
  const fmtCell = (v) => (v === null || v === undefined || v === '' ? '(kosong)' : typeof v === 'number' ? S.numStr(Math.round(v * 1e6) / 1e6) : String(v));
  function pointsFor(r) { let s = 100 - 15 * r.hints - 5 * Math.min(r.wrong, 6); if (r.solution) s = Math.min(s, 40); return Math.max(30, s); }
  function markDone(les, code) {
    const r = rec(les.id); const pts = pointsFor(r); const first = !r.done;
    r.done = true; r.score = Math.max(r.score || 0, pts); r.doneAt = Date.now(); if (code) r.code = code.slice(0, P.LIMITS.draft);
    if (first) P.startReview(store, les.id, Date.now());
    saveStore(true); renderNav(); renderHeader(); renderSolution(); renderLessonMeta();
    return { pts, first };
  }
  App.markDone = markDone;
  function checkCode() {
    if (App.debug && App.debug.isActive()) App.debug.exit(true);
    const les = lesson(); const r = rec(les.id); markLine(0);
    let res;
    if (kindOf() === 'parsons') {
      const chosen = st.pz.items.filter((x) => !x.drop).map((x) => x.i);
      if (!chosen.length) { setFeedback('Belum ada baris yang dipakai.', 'error'); return; }
      res = G.gradeParsons(les, chosen);
    } else {
      const code = App.getCode();
      if (!code.trim()) { setFeedback('Editor masih kosong — tulis kode dulu.', 'error'); return; }
      res = G.grade(les, code);
    }
    st.lastResult = res; renderResult(res);
    if (res.ok) {
      const d = markDone(les, App.getCode());
      setFeedback(d.first ? `Benar! +${d.pts} poin.` : 'Benar! Jawaban Anda tetap lulus.', 'success'); renderResult(res);
    } else {
      r.wrong += 1; saveStore(true); setFeedback(res.headline, 'error'); renderSolution();
      if (res.error && res.error.line) { const m = /baris (\d+)/.exec(res.error.text); if (m) markLine(Number(m[1]), 'error'); }
    }
    if (!les.fn && res.stage !== 'syntax' && res.stage !== 'missing') {
      const out = execute(App.getCode(), les.entry, false, true);
      if (!out.err) { renderOutput($('xlOutput'), out.res, null); showResultView(out); }
    }
    bring($('xlResult'));
  }
  function renderResult(res) {
    const box = $('xlResult'); clear(box); box.hidden = false;
    box.className = `xl-result ${res.ok ? 'xl-result--ok' : 'xl-result--bad'}`;
    box.append(h('h3', null, res.ok ? '✓ ' : '✗ ', res.headline));
    if (res.error) box.append(h('div', { class: 'xl-error' }, h('strong', null, res.error.title), h('span', null, res.error.text)));
    if (res.tips && res.tips.length) box.append(h('div', { class: 'xl-tips' }, h('strong', null, 'Petunjuk khusus untuk kode Anda'), h('ul', null, res.tips.map((t) => h('li', { text: t })))));
    if (res.dataset && res.dataset !== 'data contoh') box.append(h('p', { class: 'xl-result__note', text: `Kode diuji pada ${res.hiddenTested || 3} kumpulan data lain agar tidak sekadar menyalin angka. Kegagalan terjadi pada ${res.dataset}; rincian di bawah memakai data itu, jadi nilainya berbeda dari Buku Kerja.` }));
    if (res.checks.length) {
      box.append(h('ul', { class: 'xl-checklist' }, res.checks.map((c) => h('li', { class: c.ok ? 'is-ok' : 'is-bad' },
        h('span', { class: 'xl-checklist__label', text: `${c.ok ? '✓' : '✗'} ${c.label}` }),
        !c.ok && c.miss.length ? h('table', { class: 'xl-mini' }, h('thead', null, h('tr', null, h('th', { text: 'Sel / pemeriksaan' }), h('th', { text: 'Diharapkan' }), h('th', { text: 'Hasil Anda' }))),
          h('tbody', null, c.miss.slice(0, 6).map((m) => h('tr', null, h('td', { text: m.key }), h('td', { text: m.fmt ? String(m.want) : fmtCell(m.want) }), h('td', { text: m.fmt ? String(m.got) : fmtCell(m.got) }))), c.miss.length > 6 ? h('tr', null, h('td', { colspan: '3', text: `… dan ${c.miss.length - 6} perbedaan lainnya` })) : null)) : null))));
    }
    if (res.uses.length) box.append(h('ul', { class: 'xl-checklist xl-checklist--uses' }, res.uses.map((u) => h('li', { class: u.ok ? 'is-ok' : 'is-bad', text: `${u.ok ? '✓' : '✗'} Konsep diminta: ${u.label}` }))));
    if (res.ok) {
      const r = rec(lesson().id); const stars = r.score >= 85 ? 3 : r.score >= 60 ? 2 : 1;
      box.append(h('p', { class: 'xl-result__win' }, `${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}  Skor pelajaran: ${r.score}. `, st.idx < LESSONS.length - 1 ? 'Lanjut ke pelajaran berikutnya kapan saja.' : 'Anda menyelesaikan seluruh kursus — selamat!'));
    }
  }

  // ------------------------------ petunjuk & solusi ------------------------------
  function renderHints() {
    const les = lesson(); const total = les.hints.length; const r = rec(les.id); const box = $('xlHints'); clear(box);
    box.hidden = r.hints === 0;
    for (let i = 0; i < r.hints && i < total; i++) box.append(h('p', { class: 'xl-hint-item' }, h('strong', null, `Petunjuk ${i + 1}: `), les.hints[i]));
    const btn = $('xlShowHint'); const left = total - r.hints;
    btn.hidden = total === 0;
    btn.textContent = left > 0 ? `Tampilkan petunjuk (${r.hints}/${total})` : `Petunjuk habis (${total}/${total})`; btn.disabled = left <= 0;
  }
  function renderSolution() {
    const les = lesson(); const r = rec(les.id); const box = $('xlSolutionBox'); clear(box);
    if (!les.solution || kindOf() === 'predict') return;
    const unlocked = r.done || r.wrong >= 2 || (les.hints.length > 0 && r.hints >= les.hints.length);
    if (r.solution) {
      const pre = h('pre', { class: 'xl-example' }); pre.append(document.createTextNode(les.solution));
      box.append(h('div', { class: 'xl-solution__body' }, h('strong', null, 'Solusi referensi'), pre, h('div', { class: 'xl-actions' }, h('button', { class: 'xl-button', type: 'button', text: 'Salin ke editor', onclick: () => { if (kindOf() === 'parsons') return; setCode(les.solution); store.drafts[les.id] = les.solution; saveStore(); } }))));
      box.append(h('p', { class: 'xl-hint', text: 'Ada banyak cara benar. Bandingkan dengan jawaban Anda, lalu coba tulis ulang dengan kata-kata sendiri.' }));
      return;
    }
    if (!unlocked) { box.append(h('p', { class: 'xl-hint', text: 'Solusi referensi terbuka setelah 2 percobaan yang belum benar atau setelah semua petunjuk dipakai.' })); return; }
    box.append(h('button', { class: 'xl-button', type: 'button', text: r.done ? 'Lihat solusi referensi' : 'Lihat solusi referensi (skor pelajaran maks. 40)', onclick: () => { r.solution = true; saveStore(true); renderSolution(); } }));
  }

  // ------------------------------ susun baris (Parsons) ------------------------------
  const seedOf = (str) => { let x = 2166136261; for (const ch of str) { x ^= ch.charCodeAt(0); x = Math.imul(x, 16777619); } return x >>> 0; };
  function parsonsSolved(les, items) {
    const keep = items.map((x) => x.i); const want = les.parsons.lines.map((l, i) => [l, i]).filter(([l]) => !l.d).map(([, i]) => i);
    return keep.length === want.length && keep.every((v, k) => v === want[k]);
  }
  function initParsons() {
    const les = lesson(); const n = les.parsons.lines.length; let items = null;
    try { const saved = JSON.parse(store.drafts[les.id] || 'null'); if (Array.isArray(saved) && saved.length === n && saved.every((x) => Number.isInteger(x.i) && x.i >= 0 && x.i < n)) items = saved; } catch (e) { items = null; }
    if (!items) {
      const rng = G.mulberry32(seedOf(les.id)); let order;
      for (let t = 0; t < 12; t++) { order = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; } if (!parsonsSolved(les, order.map((i) => ({ i })))) break; }
      items = order.map((i) => ({ i, drop: false }));
    }
    st.pz = { items };
    renderParsons(); syncParsons();
  }
  function syncParsons() {
    const les = lesson(); const chosen = st.pz.items.filter((x) => !x.drop).map((x) => x.i);
    setCode(G.parsonsCode(les, chosen)); store.drafts[les.id] = JSON.stringify(st.pz.items); saveStore();
  }
  function renderParsons() {
    const les = lesson(); const box = $('xlParsons'); clear(box); const items = st.pz.items;
    box.append(h('p', { class: 'xl-hint', text: 'Geser baris dengan ▲ ▼. Tombol "Buang" menyingkirkan baris pengecoh. Kode di bawah mengikuti susunan Anda; Jalankan atau Periksa kapan saja.' }));
    const list = h('ol', { class: 'xl-pz-list' });
    items.forEach((it, k) => {
      const line = les.parsons.lines[it.i];
      list.append(h('li', { class: `xl-pz-row${it.drop ? ' is-dropped' : ''}` },
        h('code', { class: 'xl-pz-code', text: line.t }),
        h('span', { class: 'xl-pz-btns' },
          h('button', { type: 'button', class: 'xl-chip-btn', 'aria-label': 'Naikkan baris', disabled: k === 0, onclick: () => { [items[k - 1], items[k]] = [items[k], items[k - 1]]; renderParsons(); syncParsons(); }, text: '▲' }),
          h('button', { type: 'button', class: 'xl-chip-btn', 'aria-label': 'Turunkan baris', disabled: k === items.length - 1, onclick: () => { [items[k + 1], items[k]] = [items[k], items[k + 1]]; renderParsons(); syncParsons(); }, text: '▼' }),
          h('button', { type: 'button', class: 'xl-chip-btn', onclick: () => { it.drop = !it.drop; renderParsons(); syncParsons(); }, text: it.drop ? 'Pakai' : 'Buang' }))));
    });
    box.append(list); box.hidden = false;
  }

  // ------------------------------ materi & kuis ------------------------------
  function runExample(code, entry, out) {
    const o = execute(code, entry, false);
    renderOutput(out, o.res, o.err); out.classList.add('xl-example-out');
    showResultView(o);
  }
  function regChip(les) {
    const rg = les.regulasi; if (!rg || rg.status === 'bukan-regulasi') return null;
    if (rg.status === 'ditinjau') return h('span', { class: 'xl-chip-reg xl-chip-reg--ok', title: rg.sumber || '', text: `Ditinjau ${rg.terakhirDicek}` });
    return h('span', { class: 'xl-chip-reg', title: [rg.sumber, rg.catatan].filter(Boolean).join(' — '), text: 'Latihan — bukan acuan peraturan' });
  }
  function renderLessonMeta() {
    const les = lesson(); const r = rec(les.id); const meta = $('xlLessonMeta'); clear(meta);
    const lv = LEVELS.find((x) => x.id === les.level);
    meta.append(h('span', { text: `Pelajaran ${st.idx + 1} dari ${LESSONS.length}` }), h('span', { text: `Level ${les.level} · ${lv ? lv.name : ''}` }), h('span', { text: les.topic }), h('span', { text: `±${les.minutes} menit` }));
    if (kindOf() !== 'code') meta.append(h('span', { class: 'xl-chip-kind', text: KIND_LABEL[kindOf()] }));
    if (les.caseStudy) meta.append(h('span', { class: 'xl-chip-case', text: 'Studi kasus' }));
    if (les.pack) meta.append(h('span', { class: 'xl-chip-case', text: `Paket: ${les.pack.title}` }));
    const rc = regChip(les); if (rc) meta.append(rc);
    if (r.done) meta.append(h('span', { class: 'xl-chip-done', text: `Selesai · skor ${r.score}` }));
  }
  function renderLearn() {
    const les = lesson(); const learn = $('xlLearn'); clear(learn);
    les.learn.forEach((b) => {
      const [kind, a, entry, cap] = b;
      if (kind === 'p') learn.append(h('p', { text: a }));
      else if (kind === 'tip') learn.append(h('div', { class: 'xl-learning-note' }, h('strong', null, 'Tips: '), a));
      else if (kind === 'warn') learn.append(h('div', { class: 'xl-learning-note xl-learning-note--warn' }, h('strong', null, 'Perhatian: '), a));
      else if (kind === 'list') learn.append(h('ul', { class: 'xl-list' }, a.map((x) => h('li', { text: x }))));
      else if (kind === 'code') {
        const pre = h('pre', { class: 'xl-example' }); pre.append(document.createTextNode(a));
        const out = h('div', { class: 'xl-output', hidden: true, 'aria-live': 'polite' });
        learn.append(h('figure', { class: 'xl-fig' },
          cap ? h('figcaption', { text: cap }) : null, pre,
          h('div', { class: 'xl-actions xl-actions--tight' },
            h('button', { type: 'button', class: 'xl-button xl-button--run', text: '▶ Jalankan contoh', onclick: () => { runExample(a, entry, out); } }),
            isCodeKind() ? h('button', { type: 'button', class: 'xl-button', text: 'Salin ke editor', onclick: async () => { const cur = App.getCode(); if (!cur.trim() || cur === les.starter || await ask('Ganti isi editor dengan contoh ini?', 'Ganti')) { setCode(a); store.drafts[les.id] = a; saveStore(); } } }) : null),
          out));
      }
    });
  }
  function renderQuiz() {
    const les = lesson(); const r = rec(les.id); const qz = $('xlQuiz'); clear(qz);
    if (!les.quiz) { qz.hidden = true; return; }
    qz.hidden = false;
    const predict = kindOf() === 'predict';
    qz.append(h('h3', { id: 'xlQuizTitle', text: predict ? 'Prediksi Anda' : 'Cek pemahaman' }), h('p', { class: 'xl-quiz__q', text: les.quiz.q }));
    const fb = h('p', { class: 'xl-quiz__fb', role: 'status', 'aria-live': 'polite' });
    const opts = h('div', { class: 'xl-quiz__opts' });
    les.quiz.options.forEach((o, i) => {
      const bt = h('button', { type: 'button', class: 'xl-quiz__opt', text: o });
      bt.addEventListener('click', () => {
        if (i === les.quiz.answer) {
          bt.classList.add('is-right'); fb.textContent = `Tepat! ${les.quiz.why}`; fb.className = 'xl-quiz__fb xl-quiz__fb--ok';
          if (predict) { if (!r.done) { const d = markDone(les, ''); setFeedback(`Benar! +${d.pts} poin. Tekan "Jalankan" untuk membuktikannya.`, 'success'); } }
          else if (!r.quiz) { r.quiz = true; saveStore(true); renderHeader(); }
        } else {
          bt.classList.add('is-wrong'); fb.textContent = 'Belum tepat — coba pilihan lain.'; fb.className = 'xl-quiz__fb xl-quiz__fb--bad';
          if (predict && !r.done) { r.wrong += 1; saveStore(true); renderSolution(); }
        }
      });
      opts.append(bt);
    });
    if (predict ? r.done : r.quiz) { fb.textContent = `Sudah terjawab benar. ${les.quiz.why}`; fb.className = 'xl-quiz__fb xl-quiz__fb--ok'; }
    qz.append(opts, fb);
  }
  function configureEditorForKind() {
    const k = kindOf(); const code = isCodeKind();
    App.editor.setReadOnly(!code);
    $('xlParsons').hidden = k !== 'parsons';
    $('xlCheckVba').hidden = k === 'predict';
    $('xlFormat').hidden = !code; $('xlResetCode').hidden = !(code || k === 'parsons');
    $('xlTouchBar').hidden = !code || !window.matchMedia || !window.matchMedia('(pointer: coarse)').matches;
    $('xlCodeLabel').textContent = k === 'predict' ? 'Kode yang perlu Anda baca (hanya-baca)' : k === 'parsons' ? 'Kode hasil susunan Anda (hanya-baca)' : 'Kode makro';
  }
  function renderLesson() {
    const les = lesson();
    $('xlLessonTitle').textContent = les.title;
    renderLessonMeta(); renderLearn(); renderQuiz();
    $('xlTask').textContent = les.task;
    configureEditorForKind();
    if (kindOf() === 'parsons') initParsons();
    else if (kindOf() === 'predict') setCode(les.starter);
    else setCode(store.drafts[les.id] != null ? store.drafts[les.id] : les.starter);
    App.editor.setBreakpoints([]);
    $('xlOutput').hidden = true; clear($('xlOutput')); $('xlResult').hidden = true; clear($('xlResult'));
    $('xlTrace').hidden = true; $('xlStep').textContent = 'Langkah demi langkah';
    setFeedback('', ''); renderHints(); renderSolution();
    $('xlPrevious').disabled = st.idx === 0; $('xlNext').disabled = st.idx === LESSONS.length - 1;
  }

  // ------------------------------ navigasi & header ------------------------------
  const KIND_TAG = { debug: 'bug', refactor: 'refaktor', predict: 'tebak', parsons: 'susun' };
  function renderNav() {
    const nav = $('xlLessonList'); clear(nav);
    LEVELS.forEach((lv) => {
      const items = LESSONS.map((l, i) => [l, i]).filter(([l]) => l.level === lv.id);
      if (!items.length) return;
      const done = items.filter(([l]) => rec(l.id).done).length;
      nav.append(h('div', { class: 'xl-level' },
        h('div', { class: 'xl-level__head' }, h('strong', { text: `${lv.id}. ${lv.name}` }), h('span', { text: `${done}/${items.length}` })),
        h('ol', null, items.map(([l, i]) => h('li', null, h('button', {
          type: 'button', 'aria-current': i === st.idx ? 'step' : null, class: rec(l.id).done ? 'is-done' : '',
          onclick: () => goTo(i),
        }, h('span', { class: 'xl-lesson-done', text: rec(l.id).done ? '✓' : (l.caseStudy ? '★' : '') }), l.title, KIND_TAG[l.kind] ? h('span', { class: 'xl-kind-tag', text: KIND_TAG[l.kind] }) : null))))));
    });
  }
  function renderHeader() {
    const done = LESSONS.filter((l) => rec(l.id).done).length;
    const pts = LESSONS.reduce((s, l) => s + (rec(l.id).done ? rec(l.id).score : 0) + (rec(l.id).quiz ? 10 : 0), 0);
    $('xlScore').textContent = `${done} dari ${LESSONS.length} latihan selesai${pts ? ` · ${pts} poin` : ''}`;
    $('xlProgressBar').style.transform = `scaleX(${LESSONS.length ? done / LESSONS.length : 0})`;
    if (App.extras && App.extras.refreshReviewBadge) App.extras.refreshReviewBadge();
  }
  function goTo(i, opts) {
    if (App.debug && App.debug.isActive()) App.debug.exit(true);
    st.idx = Math.max(0, Math.min(LESSONS.length - 1, i)); store.current = lesson().id; saveStore(true);
    try { if (!(opts && opts.noUrl)) history.replaceState(null, '', `?lesson=${encodeURIComponent(lesson().id)}`); } catch (e) { /* abaikan */ }
    renderLesson(); renderNav(); resetView();
    if (!(opts && opts.noScroll)) bring($('xlLesson'), 'start');
  }
  App.goTo = goTo; App.renderNav = renderNav; App.renderHeader = renderHeader; App.renderLesson = renderLesson; App.checkCode = checkCode;
  App.reloadAll = () => { st.idx = Math.min(st.idx, LESSONS.length - 1); renderHeader(); renderNav(); renderLesson(); resetView(); };
  App.afterProgressChange = () => { const i = LESSONS.findIndex((l) => l.id === store.current); goTo(i >= 0 ? i : 0, { noScroll: true }); renderHeader(); };

  // ------------------------------ inisialisasi ------------------------------
  function init() {
    // paket pengajar tersimpan -> kurikulum (level 8)
    try { for (const pack of K.loadStored(window.localStorage)) K.register(pack, L); } catch (e) { /* abaikan */ }
    store = loadStore();
    const deep = P.parseDeepLink(window.location.search, window.location.hash, LESSONS);
    const wanted = deep || store.current;
    const startIdx = LESSONS.findIndex((l) => l.id === wanted);
    st.idx = startIdx >= 0 ? startIdx : 0;
    makeEditor();
    $('xlRun').addEventListener('click', () => runCode(false));
    $('xlStep').addEventListener('click', () => { if (App.debug.isActive()) App.debug.exit(); else runCode(true); });
    $('xlCheckVba').addEventListener('click', checkCode);
    $('xlShowHint').addEventListener('click', () => { const r = rec(lesson().id); if (r.hints < lesson().hints.length) { r.hints += 1; saveStore(true); renderHints(); renderSolution(); } });
    $('xlFormat').addEventListener('click', () => { App.editor.format(); setFeedback('Indentasi dirapikan.', 'success'); });
    $('xlResetCode').addEventListener('click', async () => {
      if (kindOf() === 'parsons') { delete store.drafts[lesson().id]; saveStore(); initParsons(); setFeedback('Susunan diacak ulang.', ''); return; }
      if (App.getCode() !== lesson().starter && !(await ask('Kembalikan editor ke kerangka awal? Kode Anda akan hilang.', 'Reset'))) return;
      if (App.debug.isActive()) App.debug.exit(true);
      setCode(lesson().starter); delete store.drafts[lesson().id]; saveStore(); markLine(0);
      $('xlOutput').hidden = true; $('xlResult').hidden = true; setFeedback('', ''); resetView();
    });
    $('xlPrevious').addEventListener('click', () => goTo(st.idx - 1));
    $('xlNext').addEventListener('click', () => goTo(st.idx + 1));
    $('xlRestoreData').addEventListener('click', () => { if (App.debug.isActive()) App.debug.exit(true); resetView(); $('xlOutput').hidden = true; });
    $('xlResetProgress').addEventListener('click', async () => {
      if (!(await ask('Hapus semua progres, skor, dan draf kode VBA di perangkat ini? (Paket pengajar yang diimpor tidak ikut terhapus.)', 'Hapus'))) return;
      store = P.emptyStore(LESSONS[0].id); saveStore(true); goTo(0); renderHeader();
    });
    $('xlDataGrid').addEventListener('click', (e) => {
      const td = e.target.closest('td[data-r]'); if (!td) return;
      st.sel = { r: Number(td.dataset.r), c: Number(td.dataset.c) };
      document.querySelectorAll('#xlDataGrid .xl-cell--selected').forEach((x) => x.classList.remove('xl-cell--selected'));
      td.classList.add('xl-cell--selected'); updateFormulaBar();
    });
    $('xlTouchBar').addEventListener('click', (e) => { const b = e.target.closest('[data-ins]'); if (b) App.editor.insert(b.getAttribute('data-ins')); });
    renderHeader(); renderNav(); renderLesson(); resetView();
    if (App.debug && App.debug.mount) App.debug.mount();
    if (App.extras && App.extras.mount) App.extras.mount();
    App.ready = true;
  }
  App.init = init;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(init, 0)); else setTimeout(init, 0);
})();
