/* app-debug.js — debugger berbasis jejak (trace) simulator: Step Into/Over/Out, lanjut ke breakpoint, mundur, putar otomatis,
 * tumpukan panggilan, tabel variabel, ekspresi Watch, dan Jendela Immediate interaktif. Menempel ke window.VBAApp.debug. */
(function () {
  'use strict';
  const A = window.VBAApp;
  if (!A) return;
  const { $, h, clear, E } = A;
  const D = { t: null, play: null, watches: [] };

  const isActive = () => !!D.t;
  const badge = () => (D.t ? `Langkah ${D.t.idx + 1}` : '');

  function start(code) {
    const out = A.execute(code, A.lesson().entry, true);
    const steps = out.res && out.res.trace;
    if (!steps || !steps.length) {
      A.renderOutput($('xlOutput'), out.res, out.err); A.markLine(out.line, 'error');
      A.setFeedback(out.err ? `Error pada baris ${out.line || '?'}.` : 'Tidak ada langkah untuk ditelusuri.', 'error'); return;
    }
    D.t = { steps, idx: 0, res: out.res, err: out.err, prog: out.prog, truncated: steps.length >= 700 };
    A.st.mode = 'trace'; A.editor.setReadOnly(true);
    $('xlTrace').hidden = false; $('xlStep').textContent = 'Keluar dari mode langkah';
    showStep(0);
  }
  function exit(silent) {
    if (!D.t) return;
    clearInterval(D.play); D.play = null; D.t = null;
    A.editor.setReadOnly(!A.isCodeKind());
    $('xlTrace').hidden = true; $('xlStep').textContent = 'Langkah demi langkah';
    A.markLine(0);
    if (!silent) { A.st.mode = 'initial'; A.resetView(); }
  }
  function viewAt(idx) {
    const view = A.cloneView(A.st.initial);
    for (let k = 0; k <= idx; k++) A.applyWrites(view, D.t.steps[k].writes);
    return view;
  }
  function showStep(i) {
    const t = D.t; if (!t) return;
    t.idx = Math.max(0, Math.min(t.steps.length - 1, i));
    const step = t.steps[t.idx]; const last = t.idx === t.steps.length - 1;
    A.st.view = viewAt(t.idx); A.st.mode = 'trace'; A.renderBook();
    A.markLine(step.line, step.line ? 'step' : null);
    if (last && step.error && t.res.error) A.markLine(t.res.error.line, 'error');
    const partial = { messages: t.res.messages.slice(0, step.msgs), immediate: t.res.immediate.slice(0, step.imm) };
    A.renderOutput($('xlOutput'), partial, last ? t.err : null);
    if (!partial.messages.length && !partial.immediate.length && !(last && t.err)) $('xlOutput').hidden = true;
    renderPanel(step, last);
    A.setFeedback('Mode langkah aktif — editor dikunci. Tekan "Keluar dari mode langkah" untuk mengedit.', '');
  }
  const nextWhere = (pred) => { const t = D.t; for (let i = t.idx + 1; i < t.steps.length; i++) if (pred(t.steps[i], i)) return i; return t.steps.length - 1; };
  const stepInto = () => showStep(D.t.idx + 1);
  const stepOver = () => { const d = D.t.steps[D.t.idx].depth; showStep(nextWhere((s) => s.line === null || s.depth <= d)); };
  const stepOut = () => { const d = D.t.steps[D.t.idx].depth; showStep(nextWhere((s) => s.line === null || s.depth < d)); };
  const cont = () => { const bps = new Set(A.editor.getBreakpoints()); showStep(nextWhere((s) => s.line === null || bps.has(s.line))); };
  function togglePlay() {
    if (D.play) { clearInterval(D.play); D.play = null; showStep(D.t.idx); return; }
    D.play = setInterval(() => {
      if (!D.t || D.t.idx >= D.t.steps.length - 1) { clearInterval(D.play); D.play = null; if (D.t) showStep(D.t.idx); return; }
      showStep(D.t.idx + 1);
    }, 650);
    showStep(D.t.idx);
  }

  // ---- evaluasi pada keadaan langkah (Watch & Immediate) ----
  function evalAtStep(src, statement) {
    const t = D.t; const step = t.steps[t.idx];
    const wb = A.workbookFromView(A.st.view);
    return E.evalSnippet(t.prog, wb, src, { statement, preset: step.raw });
  }
  const shortErr = (e) => `${e.title}: ${e.message}`;
  function watchValue(expr) {
    const r = evalAtStep(expr, false);
    return r.error ? { err: shortErr(r.error) } : { text: r.text };
  }
  function addWatch(expr) {
    expr = expr.trim(); if (!expr || D.watches.includes(expr) || D.watches.length >= 10) return;
    D.watches.push(expr); if (D.t) showStep(D.t.idx);
  }

  function renderPanel(step, last) {
    const t = D.t; const box = $('xlTrace'); clear(box);
    const btn = (label, fn, dis, id, title) => h('button', { type: 'button', class: 'xl-button', id, disabled: dis, title, onclick: fn, text: label });
    const first = t.idx === 0;
    box.append(
      h('div', { class: 'xl-trace__bar', role: 'toolbar', 'aria-label': 'Kendali debugger' },
        btn('⏮', () => showStep(0), first, 'xlTraceFirst', 'Ke langkah pertama'), btn('◀ Mundur', () => showStep(t.idx - 1), first, 'xlTracePrev', 'Satu langkah mundur'),
        btn('Maju ▶', stepInto, last, 'xlTraceNext', 'Step Into: satu langkah (masuk ke prosedur)'),
        btn('Lewati ⤼', stepOver, last, 'xlTraceOver', 'Step Over: lewati isi prosedur yang dipanggil'),
        btn('Keluar ⤴', stepOut, last, 'xlTraceOut', 'Step Out: selesaikan prosedur saat ini'),
        btn('Lanjut ke breakpoint', cont, last, 'xlTraceCont', 'Berjalan sampai baris ber-breakpoint (klik nomor baris untuk memasang)'),
        btn(D.play ? '⏸ Jeda' : '▶ Putar otomatis', togglePlay, last, 'xlTracePlay'),
        btn('⏭', () => showStep(t.steps.length - 1), last, 'xlTraceLast', 'Ke langkah terakhir'),
        h('span', { class: 'xl-trace__pos', text: `Langkah ${t.idx + 1} dari ${t.steps.length}` })),
      h('p', { class: 'xl-trace__msg', text: step.line ? `Baris ${step.line} akan dijalankan berikutnya. Nilai variabel adalah keadaan SEBELUM baris itu dieksekusi.` : (step.error ? 'Makro berhenti karena error.' : 'Makro selesai.') + (t.truncated ? ' (Jejak dipotong pada 700 langkah.)' : '') }),
      step.stack && step.stack.length ? h('p', { class: 'xl-trace__stack' }, h('strong', null, 'Tumpukan panggilan: '), step.stack.join(' › ')) : null,
      step.vars.length ? h('table', { class: 'xl-mini xl-watch' }, h('thead', null, h('tr', null, h('th', { text: 'Variabel' }), h('th', { text: 'Nilai' }))), h('tbody', null, step.vars.map((v) => h('tr', null, h('td', { text: v[0] }), h('td', { text: v[1] }))))) : h('p', { class: 'xl-hint', text: 'Belum ada variabel pada prosedur ini.' }));
    // Watch
    const input = h('input', { type: 'text', class: 'xl-input', id: 'xlWatchInput', 'aria-label': 'Ekspresi Watch', placeholder: 'mis. jumlah * 2  atau  Cells(2, 5).Value', autocomplete: 'off', spellcheck: 'false' });
    const add = () => { addWatch(input.value); };
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } });
    const wBox = h('div', { class: 'xl-watch-box' }, h('strong', null, 'Watch (ekspresi yang dipantau)'),
      h('div', { class: 'xl-imm-row' }, input, h('button', { type: 'button', class: 'xl-button xl-button--small', id: 'xlWatchAdd', onclick: add, text: 'Tambah' })));
    if (D.watches.length) {
      wBox.append(h('table', { class: 'xl-mini' }, h('thead', null, h('tr', null, h('th', { text: 'Ekspresi' }), h('th', { text: 'Nilai di langkah ini' }), h('th', { text: '' }))),
        h('tbody', null, D.watches.map((w) => { const v = watchValue(w); return h('tr', null, h('td', { class: 'xl-mono', text: w }), h('td', { class: v.err ? 'xl-watch-err' : 'xl-mono', text: v.err || v.text }), h('td', null, h('button', { type: 'button', class: 'xl-chip-btn', 'aria-label': `Hapus watch ${w}`, onclick: () => { D.watches = D.watches.filter((x) => x !== w); showStep(t.idx); }, text: '✕' }))); }))));
    }
    box.append(wBox);
  }

  // ---- Jendela Immediate ----
  function immLog(lines) {
    const log = $('xlImmLog'); log.textContent += `${lines.join('\n')}\n`; log.scrollTop = log.scrollHeight;
  }
  function runImmediate(text) {
    const src = text.trim(); if (!src) return;
    const isExpr = src[0] === '?'; const body = isExpr ? src.slice(1).trim() : src;
    const lines = [`> ${src}`];
    let r; let note = '';
    if (D.t) { r = evalAtStep(body, !isExpr); if (!isExpr) note = '(dijalankan pada salinan langkah ini; Buku Kerja tidak berubah)'; }
    else {
      const ctx = A.st.runCtx;
      let prog = ctx && ctx.prog; let wb = ctx && ctx.wb;
      if (!prog) { try { prog = E.parse(A.getCode()); } catch (e) { prog = E.parse('Sub __kosong()\nEnd Sub'); } }
      if (!wb) { wb = A.S.Workbook.fromSpec(A.lesson().data(A.G.mulberry32(7), true)); note = '(dijalankan pada data awal)'; }
      r = E.evalSnippet(prog, wb, body, { statement: !isExpr });
      if (!r.error && !isExpr && ctx) A.showResultView({ wb, prog });
    }
    if (r.error) lines.push(`Error: ${shortErr(r.error)}`);
    else {
      if (isExpr) lines.push(r.text); else if (!r.messages.length && !r.immediate.length) lines.push('OK');
      r.messages.forEach((m) => lines.push(`[MsgBox] ${m.text}`)); r.immediate.forEach((x) => lines.push(x));
    }
    if (note) lines.push(note);
    immLog(lines);
  }
  function mount() {
    const input = $('xlImmInput');
    if (!input) return;
    const hist = []; let hi = 0;
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); const v = input.value; if (v.trim()) { hist.push(v); hi = hist.length; runImmediate(v); input.value = ''; } }
      else if (e.key === 'ArrowUp' && hist.length) { e.preventDefault(); hi = Math.max(0, hi - 1); input.value = hist[hi]; }
      else if (e.key === 'ArrowDown' && hist.length) { e.preventDefault(); hi = Math.min(hist.length, hi + 1); input.value = hist[hi] || ''; }
    });
  }

  A.debug = { isActive, start, exit, refresh: () => { if (D.t) showStep(D.t.idx); }, mount, badge, runImmediate };
})();
