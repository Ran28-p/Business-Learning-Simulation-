/* app-extras.js — fitur pendamping: tes penempatan, ulangan berjarak, ekspor/impor progres, rekap kelas (CSV),
 * unduh .bas dan buku kerja .xlsx, laporan masalah, serta paket pelajaran buatan pengajar. Menempel ke window.VBAApp.extras. */
(function () {
  'use strict';
  const A = window.VBAApp;
  if (!A) return;
  const { $, h, clear, S, G, P, K } = A;
  const PL = window.VBAPlacement;

  // ---------------------------------- util ----------------------------------
  function download(name, text, mime) {
    const blob = new Blob([text], { type: mime || 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob); const a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }
  const slug = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'x';
  const today = () => new Date().toISOString().slice(0, 10).replace(/-/g, '');
  function openDialog(title, body) {
    $('xlDialogTitle').textContent = title; clear($('xlDialogBody')); $('xlDialogBody').append(body);
    const d = $('xlDialog'); if (!d.open) { if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', ''); }
  }
  function closeDialog() { const d = $('xlDialog'); if (d.open) { if (typeof d.close === 'function') d.close(); else d.removeAttribute('open'); } }
  const note = (t) => h('p', { class: 'xl-hint', text: t });

  // ---------------------------------- tes penempatan ----------------------------------
  function openPlacement() {
    const form = h('form', { class: 'xl-form', id: 'xlPlacementForm' });
    form.append(note('12 soal singkat (2 per level) untuk menentukan titik mulai yang pas. Tidak ada nilai buruk: hasilnya hanya rekomendasi, dan Anda tetap bebas memilih pelajaran mana pun.'));
    PL.QUESTIONS.forEach((q, i) => {
      const fs = h('fieldset', { class: 'xl-fieldset' }, h('legend', { text: `${i + 1}. ${q.q}` }));
      if (q.code) { const pre = h('pre', { class: 'xl-example' }); pre.append(document.createTextNode(q.code)); fs.append(pre); }
      q.options.forEach((o, k) => fs.append(h('label', { class: 'xl-radio' }, h('input', { type: 'radio', name: q.id, value: String(k) }), ` ${o}`)));
      form.append(fs);
    });
    form.append(h('div', { class: 'xl-actions' }, h('button', { type: 'submit', class: 'xl-button xl-button--primary', id: 'xlPlacementSubmit', text: 'Lihat rekomendasi' })));
    form.addEventListener('submit', (e) => {
      e.preventDefault(); const answers = {};
      PL.QUESTIONS.forEach((q) => { const c = form.querySelector(`input[name="${q.id}"]:checked`); answers[q.id] = c ? Number(c.value) : -1; });
      showPlacementResult(answers);
    });
    openDialog('Tes penempatan VBA', form);
  }
  function showPlacementResult(answers) {
    const rec = PL.recommend(answers, A.LESSONS);
    A.store.placement = { level: rec.level, lessonId: rec.lessonId, at: Date.now() }; A.saveStore(true);
    const les = A.LESSONS.find((l) => l.id === rec.lessonId); const lv = A.LEVELS.find((x) => x.id === rec.level);
    const box = h('div', { class: 'xl-placement-result', id: 'xlPlacementResult' },
      h('h3', { text: `Skor ${rec.correct} dari ${rec.of}` }),
      h('p', null, 'Rekomendasi titik mulai: ', h('strong', { text: `Level ${rec.level} — ${lv ? lv.name : ''}` }), les ? `, pelajaran "${les.title}".` : '.'),
      h('ul', { class: 'xl-list' }, Object.keys(rec.perLevel).map((l) => h('li', { text: `Level ${l}: ${rec.perLevel[l].ok} dari ${rec.perLevel[l].n} benar` }))));
    const wrong = PL.QUESTIONS.filter((q) => answers[q.id] !== q.answer);
    if (wrong.length) box.append(h('details', null, h('summary', { text: `Pembahasan ${wrong.length} soal yang belum tepat` }), h('ul', { class: 'xl-list' }, wrong.map((q) => h('li', null, h('strong', { text: q.q }), ` — ${q.why}`)))));
    box.append(h('div', { class: 'xl-actions' }, les ? h('button', { type: 'button', class: 'xl-button xl-button--primary', id: 'xlPlacementGo', text: 'Mulai dari sana', onclick: () => { closeDialog(); A.goTo(A.LESSONS.indexOf(les)); } }) : null, h('button', { type: 'button', class: 'xl-button', text: 'Tutup', onclick: closeDialog })));
    openDialog('Hasil tes penempatan', box);
  }

  // ---------------------------------- ulangan berjarak ----------------------------------
  function dueList() { return P.dueReviews(A.store, A.LESSONS, Date.now()); }
  function refreshReviewBadge() {
    const b = $('xlReviewBtn'); if (!b) return;
    const n = dueList().length; b.textContent = n ? `Ulangan (${n})` : 'Ulangan'; b.classList.toggle('xl-button--primary', n > 0);
  }
  function openReview() {
    const due = dueList();
    if (!due.length) { openDialog('Ulangan berjarak', h('div', null, h('p', { text: 'Belum ada ulangan yang jatuh tempo.' }), note('Setiap pelajaran yang Anda selesaikan dijadwalkan untuk diulang (1, 3, 7, 16, lalu 35 hari kemudian). Menjawab benar memperpanjang jarak ulangan; menjawab salah mengembalikannya ke 1 hari.'))); return; }
    let i = 0; let correct = 0; const box = h('div', { id: 'xlReviewBox' });
    const render = () => {
      clear(box);
      if (i >= due.length) { box.append(h('h3', { text: `Selesai: ${correct} dari ${due.length} benar` }), note('Jadwal ulangan berikutnya sudah diperbarui.'), h('div', { class: 'xl-actions' }, h('button', { type: 'button', class: 'xl-button', text: 'Tutup', onclick: closeDialog }))); refreshReviewBadge(); return; }
      const les = A.LESSONS.find((l) => l.id === due[i]);
      if (!les || !les.quiz) { i++; render(); return; }
      const fb = h('p', { class: 'xl-quiz__fb', role: 'status', 'aria-live': 'polite' }); const opts = h('div', { class: 'xl-quiz__opts' });
      box.append(h('p', { class: 'xl-hint', text: `Soal ${i + 1} dari ${due.length} · dari pelajaran "${les.title}"` }), h('p', { class: 'xl-quiz__q', text: les.quiz.q }), opts, fb);
      les.quiz.options.forEach((o, k) => {
        const bt = h('button', { type: 'button', class: 'xl-quiz__opt', text: o });
        bt.addEventListener('click', () => {
          const ok = k === les.quiz.answer; if (ok) correct++;
          P.scheduleReview(A.store, les.id, ok, Date.now()); A.saveStore(true);
          opts.querySelectorAll('button').forEach((x) => { x.disabled = true; }); bt.classList.add(ok ? 'is-right' : 'is-wrong');
          fb.textContent = `${ok ? 'Tepat!' : 'Belum tepat.'} ${les.quiz.why}`; fb.className = `xl-quiz__fb xl-quiz__fb--${ok ? 'ok' : 'bad'}`;
          box.append(h('div', { class: 'xl-actions' }, h('button', { type: 'button', class: 'xl-button xl-button--primary', id: 'xlReviewNext', text: i + 1 < due.length ? 'Soal berikutnya' : 'Selesai', onclick: () => { i++; render(); } })));
        });
        opts.append(bt);
      });
    };
    render(); openDialog('Ulangan berjarak', box);
  }

  // ---------------------------------- ekspor/impor progres, rekap ----------------------------------
  function exportProgress() { download(`vba-progres-${today()}.json`, P.exportJson(A.store, Date.now()), 'application/json'); }
  function importProgressFile(file) {
    const reader = new FileReader();
    reader.onload = () => {
      const res = P.importJson(String(reader.result), A.LESSONS[0].id);
      if (!res.ok) { openDialog('Impor progres gagal', h('p', { class: 'xl-error', text: res.error })); return; }
      const n = Object.values(res.store.lessons).filter((x) => x.done).length;
      const box = h('div', null, h('p', { text: `Berkas berisi ${n} pelajaran selesai. Pilih cara menerapkannya:` }),
        h('div', { class: 'xl-actions' },
          h('button', { type: 'button', class: 'xl-button xl-button--primary', id: 'xlImportMerge', text: 'Gabungkan (ambil hasil terbaik)', onclick: () => { A.store = P.mergeStores(A.store, res.store); A.saveStore(true); closeDialog(); A.afterProgressChange(); } }),
          h('button', { type: 'button', class: 'xl-button', id: 'xlImportReplace', text: 'Ganti progres saat ini', onclick: () => { A.store = res.store; A.saveStore(true); closeDialog(); A.afterProgressChange(); } }),
          h('button', { type: 'button', class: 'xl-button', text: 'Batal', onclick: closeDialog })));
      openDialog('Impor progres', box);
    };
    reader.onerror = () => openDialog('Impor progres gagal', h('p', { class: 'xl-error', text: 'Berkas tidak dapat dibaca.' }));
    reader.readAsText(file);
  }
  function openRecap() {
    const input = h('input', { type: 'text', class: 'xl-input', id: 'xlRecapName', maxlength: String(P.LIMITS.name), value: A.store.profile.name || '', autocomplete: 'name' });
    const box = h('div', null, note('Rekap berisi skor, percobaan, dan petunjuk per pelajaran — dibuat di perangkat ini dan hanya diunduh sebagai berkas (tidak dikirim ke mana pun). Berikan berkas itu kepada pengajar bila diminta.'),
      h('label', { class: 'xl-label', for: 'xlRecapName', text: 'Nama (opsional, tercantum di berkas)' }), input,
      h('div', { class: 'xl-actions' }, h('button', { type: 'button', class: 'xl-button xl-button--primary', id: 'xlRecapDownload', text: 'Unduh CSV', onclick: () => {
        A.store.profile.name = input.value.trim().slice(0, P.LIMITS.name); A.saveStore(true);
        download(`rekap-vba-${slug(A.store.profile.name) || 'peserta'}-${today()}.csv`, `\uFEFFsep=,\n${P.recapCsv(A.store, A.LESSONS, Date.now())}`, 'text/csv;charset=utf-8'); closeDialog();
      } })));
    openDialog('Rekap kelas (CSV)', box);
  }

  // ---------------------------------- .bas, .xlsx, laporan ----------------------------------
  function basText() {
    const les = A.lesson(); const name = `Latihan_${les.id.replace(/[^A-Za-z0-9]/g, '_')}`.slice(0, 31);
    const code = A.getCode().replace(/\r?\n/g, '\r\n');
    return `Attribute VB_Name = "${name}"\r\n' Latihan: ${les.title.replace(/[\r\n]/g, ' ')}\r\n' Dibuat dari simulator VBA Interaktif. Uji di salinan buku kerja Anda.\r\n${code}\r\n`;
  }
  function exportBas() {
    if (!A.getCode().trim()) { A.setFeedback('Editor masih kosong — tidak ada yang diunduh.', 'error'); return; }
    download(`latihan-${A.lesson().id}.bas`, basText(), 'text/plain;charset=utf-8');
    openDialog('Menjalankan di Excel asli', h('div', null,
      h('ol', { class: 'xl-list' }, [
        'Buka Excel desktop, buat buku kerja baru, lalu simpan sebagai "Excel Macro-Enabled Workbook (.xlsm)".',
        'Tekan Alt+F11 untuk membuka editor VBA.',
        'Pilih menu File → Import File…, lalu pilih berkas .bas yang baru diunduh.',
        'Tempel data latihan pada lembar kerja (tombol "Unduh buku kerja .xlsx" menyediakan datanya), lalu jalankan makro dengan F5.',
      ].map((t) => h('li', { text: t }))),
      note('Bila Excel memblokir makro, buka Trust Center dan izinkan makro untuk berkas ini. Selalu coba pada salinan. Simulator meniru VBA, tetapi Excel asli adalah acuan akhir — terutama untuk format angka dan tanggal sesuai pengaturan regional.'),
      h('div', { class: 'xl-actions' }, h('button', { type: 'button', class: 'xl-button', text: 'Tutup', onclick: closeDialog }))));
  }
  function loadExcelJS() {
    if (window.ExcelJS) return Promise.resolve(window.ExcelJS);
    return new Promise((resolve, reject) => {
      const s = document.createElement('script'); s.src = '../vendor/exceljs/exceljs.min.js';
      s.onload = () => (window.ExcelJS ? resolve(window.ExcelJS) : reject(new Error('ExcelJS tidak tersedia'))); s.onerror = () => reject(new Error('ExcelJS gagal dimuat (periksa koneksi atau cache offline)'));
      document.head.appendChild(s);
    });
  }
  async function exportXlsx() {
    const les = A.lesson();
    try {
      const X = await loadExcelJS(); const spec = les.data(G.mulberry32(7), true); const wb = new X.Workbook();
      for (const [name, rows] of Object.entries(spec.sheets)) {
        const ws = wb.addWorksheet(name);
        rows.forEach((row, i) => row.forEach((v, j) => {
          if (v === null || v === undefined || v === '') return; const cell = ws.getCell(i + 1, j + 1);
          if (v && typeof v === 'object' && v.date) { const ser = S.parseDateText(v.date); cell.value = new Date(Date.UTC(1899, 11, 30) + ser * 86400000); cell.numFmt = 'dd/mm/yyyy'; } else if (typeof v === 'string' && v[0] === '=') cell.value = { formula: v.slice(1) }; else cell.value = v;
        }));
        if (rows.length) ws.getRow(1).font = { bold: true }; ws.columns.forEach((c) => { c.width = 16; });
      }
      const buf = await wb.xlsx.writeBuffer();
      download(`latihan-${les.id}.xlsx`, new Blob([buf]), 'application/octet-stream');
      A.setFeedback('Buku kerja latihan diunduh (.xlsx tidak memuat makro — impor berkas .bas ke dalamnya).', 'success');
    } catch (e) { A.setFeedback(`Gagal membuat .xlsx: ${e.message}`, 'error'); }
  }
  function reportText() {
    const les = A.lesson(); const res = A.st.lastResult;
    return [`Laporan masalah — VBA Interaktif`, `Pelajaran: ${les.id} (${les.title})`, `Waktu: ${new Date().toISOString()}`, `Peramban: ${navigator.userAgent}`,
      `Hasil penilaian terakhir: ${res ? `${res.stage} — ${res.headline}` : '(belum diperiksa)'}`, `Jelaskan masalahnya di sini: `, '', '--- Kode ---', A.getCode()].join('\n');
  }
  function openReport() {
    const ta = h('textarea', { class: 'xl-report-text', id: 'xlReportText', rows: '14', readonly: true, 'aria-label': 'Isi laporan' }); ta.value = reportText();
    const status = h('p', { class: 'xl-hint', role: 'status' });
    const box = h('div', null, note('Teks di bawah tidak dikirim ke mana pun. Salin lalu kirim kepada pengajar atau pengelola aplikasi lewat saluran yang Anda pilih sendiri.'), ta, status,
      h('div', { class: 'xl-actions' }, h('button', { type: 'button', class: 'xl-button xl-button--primary', id: 'xlReportCopy', text: 'Salin ke papan klip', onclick: async () => {
        try { await navigator.clipboard.writeText(ta.value); status.textContent = 'Tersalin.'; } catch (e) { ta.removeAttribute('readonly'); ta.focus(); ta.select(); status.textContent = 'Pilih semua sudah dilakukan — tekan Ctrl+C untuk menyalin.'; }
      } }), h('button', { type: 'button', class: 'xl-button', text: 'Tutup', onclick: closeDialog })));
    openDialog('Laporkan masalah', box);
  }

  // ---------------------------------- paket pengajar ----------------------------------
  let draft = { title: '', author: '', lessons: [] };
  function packsStored() { return K.loadStored(window.localStorage); }
  function persistPack(pack) {
    const list = packsStored().filter((p) => p.id !== pack.id); list.push(pack);
    if (!K.saveStored(window.localStorage, list)) return false;
    K.register(pack, A.L); A.reloadAll(); return true;
  }
  function removePack(id) {
    K.saveStored(window.localStorage, packsStored().filter((p) => p.id !== id)); K.unregister(id, A.L);
    A.reloadAll(); openPacks('list');
  }
  function openPacks(tab) {
    const tabs = h('div', { class: 'xl-tabs', role: 'tablist' }); const body = h('div', { class: 'xl-tabpanel' });
    const defs = [['list', 'Terpasang'], ['import', 'Impor berkas'], ['create', 'Buat paket']];
    defs.forEach(([k, label]) => tabs.append(h('button', { type: 'button', role: 'tab', class: `xl-sheet-tab${tab === k ? ' xl-sheet-tab--active' : ''}`, 'aria-selected': String(tab === k), id: `xlPackTab-${k}`, text: label, onclick: () => openPacks(k) })));
    if (tab === 'list') {
      const packs = packsStored();
      body.append(note('Paket pelajaran dibuat pengajar dan dibagikan sebagai berkas .json. Setelah diimpor, pelajarannya muncul di Level 8 dan dinilai otomatis dengan cara yang sama seperti pelajaran bawaan.'));
      if (!packs.length) body.append(h('p', { text: 'Belum ada paket terpasang.' }));
      packs.forEach((p) => body.append(h('div', { class: 'xl-pack-row' }, h('div', null, h('strong', { text: p.title }), h('div', { class: 'xl-hint', text: `${p.lessons.length} pelajaran${p.author ? ` · ${p.author}` : ''}` })),
        h('div', { class: 'xl-actions' }, h('button', { type: 'button', class: 'xl-button xl-button--small', text: 'Unduh .json', onclick: () => download(`paket-${p.id}.json`, K.toJson(p), 'application/json') }), h('button', { type: 'button', class: 'xl-button xl-button--small', text: 'Hapus', onclick: async () => { closeDialog(); if (await A.ask(`Hapus paket "${p.title}"? Progres pelajaran paket ini tetap tersimpan tetapi tidak tampil.`, 'Hapus')) removePack(p.id); else openPacks('list'); } })))));
    } else if (tab === 'import') {
      const status = h('div', { id: 'xlPackStatus', 'aria-live': 'polite' });
      const inp = h('input', { type: 'file', id: 'xlPackFile', accept: '.json,application/json', 'aria-label': 'Pilih berkas paket' });
      inp.addEventListener('change', () => {
        const f = inp.files && inp.files[0]; if (!f) return; clear(status);
        const r = new FileReader();
        r.onload = () => {
          const res = K.fromJson(String(r.result));
          if (!res.ok) { status.append(h('div', { class: 'xl-error' }, h('strong', { text: 'Paket tidak valid' }), h('ul', null, res.errors.slice(0, 8).map((e) => h('li', { text: e }))))); return; }
          if (!persistPack(res.pack)) { status.append(h('div', { class: 'xl-error', text: 'Penyimpanan peramban penuh atau dimatikan; paket tidak tersimpan.' })); return; }
          status.append(h('p', { class: 'xl-feedback xl-feedback--success', text: `Paket "${res.pack.title}" terpasang (${res.pack.lessons.length} pelajaran, Level 8).` }));
        };
        r.readAsText(f);
      });
      body.append(note('Pilih berkas paket (.json) dari pengajar Anda. Isi berkas diperiksa dulu: hanya data pelajaran dan kode VBA yang berjalan di simulator aman; tidak ada skrip lain yang dijalankan.'), inp, status);
    } else renderCreate(body);
    openDialog('Paket pengajar', h('div', null, tabs, body));
  }
  function renderCreate(body) {
    const f = {}; const field = (id, label, tag, attrs) => { f[id] = h(tag, Object.assign({ id: `xlPk-${id}`, class: tag === 'input' ? 'xl-input' : 'xl-textarea' }, attrs || {})); return h('div', { class: 'xl-field' }, h('label', { class: 'xl-label', for: `xlPk-${id}`, text: label }), f[id]); };
    const status = h('div', { id: 'xlPkStatus', 'aria-live': 'polite' }); const listBox = h('div', { id: 'xlPkList' });
    const renderList = () => { clear(listBox); draft.lessons.forEach((l, i) => listBox.append(h('div', { class: 'xl-pack-row' }, h('span', { text: `${i + 1}. ${l.title}` }), h('button', { type: 'button', class: 'xl-chip-btn', 'aria-label': `Hapus ${l.title}`, onclick: () => { draft.lessons.splice(i, 1); renderList(); }, text: '✕' })))); };
    const req = h('fieldset', { class: 'xl-fieldset' }, h('legend', { text: 'Konsep yang wajib dipakai (opsional)' }), Object.entries(K.REQUIRES).map(([k, v]) => h('label', { class: 'xl-radio' }, h('input', { type: 'checkbox', value: k, name: 'pkreq' }), ` ${v.label}`)));
    body.append(
      note('Buat satu pelajaran dari data contoh + kode solusi Anda. Simulator menjalankan solusi pada data lalu mencatat sel yang berubah dan pesan MsgBox sebagai hasil yang diharapkan. Tambahkan variasi data agar jawaban yang sekadar menyalin angka tidak lulus. Untuk beberapa lembar kerja, edit berkas .json hasilnya (format di docs/PANDUAN-PELAJARAN-VBA.md).'),
      field('ptitle', 'Judul paket', 'input', { value: draft.title, maxlength: '120' }), field('pauthor', 'Penulis (opsional)', 'input', { value: draft.author, maxlength: '120' }),
      h('hr'), h('strong', { text: 'Pelajaran baru' }),
      field('ltitle', 'Judul pelajaran', 'input', { maxlength: '120' }), field('ltask', 'Tugas untuk pelajar', 'textarea', { rows: '3' }), field('lentry', 'Nama prosedur yang dinilai (mis. HitungTotal)', 'input', { maxlength: '40' }),
      field('lstarter', 'Kerangka awal kode', 'textarea', { rows: '4', spellcheck: 'false' }), field('lsolution', 'Kode solusi (dipakai menghitung hasil yang diharapkan)', 'textarea', { rows: '8', spellcheck: 'false' }),
      field('lsheet', 'Nama lembar kerja', 'input', { value: 'Data', maxlength: '31' }),
      field('ldata0', 'Data contoh (tempel dari Excel, termasuk baris judul)', 'textarea', { rows: '5', spellcheck: 'false' }),
      field('ldata1', 'Variasi data 1 (opsional)', 'textarea', { rows: '4', spellcheck: 'false' }), field('ldata2', 'Variasi data 2 (opsional)', 'textarea', { rows: '4', spellcheck: 'false' }),
      field('lhint1', 'Petunjuk 1 (opsional)', 'input'), field('lhint2', 'Petunjuk 2 (opsional)', 'input'), field('lhint3', 'Petunjuk 3 (opsional)', 'input'), req,
      h('div', { class: 'xl-actions' }, h('button', { type: 'button', class: 'xl-button xl-button--primary', id: 'xlPkAdd', text: 'Uji & tambahkan pelajaran', onclick: () => addLesson() })),
      status, h('hr'), h('strong', { text: 'Pelajaran dalam paket ini' }), listBox,
      h('div', { class: 'xl-actions' }, h('button', { type: 'button', class: 'xl-button xl-button--primary', id: 'xlPkSave', text: 'Simpan paket', onclick: () => savePack() }), h('button', { type: 'button', class: 'xl-button', id: 'xlPkDownload', text: 'Unduh .json', onclick: () => savePack(true) })));
    renderList();
    function addLesson() {
      clear(status); const errs = []; const v = (id) => f[id].value; draft.title = v('ptitle').trim(); draft.author = v('pauthor').trim();
      const entry = v('lentry').trim(); const sheet = v('lsheet').trim() || 'Data';
      if (!v('ltitle').trim()) errs.push('Judul pelajaran wajib.'); if (!v('ltask').trim()) errs.push('Tugas wajib.'); if (!entry) errs.push('Nama prosedur wajib.'); if (!v('lsolution').trim()) errs.push('Kode solusi wajib.'); if (!v('ldata0').trim()) errs.push('Data contoh wajib.');
      if (errs.length) { status.append(h('div', { class: 'xl-error' }, h('ul', null, errs.map((e) => h('li', { text: e }))))); return; }
      const cases = [];
      for (const k of ['ldata0', 'ldata1', 'ldata2']) {
        if (!v(k).trim()) continue;
        const r = K.buildCase({ [sheet]: K.parseTsv(v(k)) }, sheet, v('lsolution'), entry, []);
        if (r.error) { status.append(h('div', { class: 'xl-error' }, h('strong', { text: `Solusi gagal pada ${k === 'ldata0' ? 'data contoh' : `variasi ${k.slice(-1)}`}` }), h('span', { text: `${r.error.title}: ${r.error.message}${r.error.line ? ` (baris ${r.error.line})` : ''}` }))); return; }
        cases.push(r.case);
      }
      const id = slug(v('ltitle')); if (draft.lessons.some((l) => l.id === id)) { status.append(h('div', { class: 'xl-error', text: 'Judul ini sudah dipakai di paket; gunakan judul lain.' })); return; }
      const lesson = { id, title: v('ltitle').trim(), task: v('ltask').trim(), entry, starter: v('lstarter').trim() || `Sub ${entry}()\n    \nEnd Sub`, solution: v('lsolution'), hints: ['lhint1', 'lhint2', 'lhint3'].map(v).map((x) => x.trim()).filter(Boolean), requires: [...body.querySelectorAll('input[name="pkreq"]:checked')].map((x) => x.value), cases };
      draft.lessons.push(lesson); renderList();
      const first = cases[0].expect;
      status.append(h('p', { class: 'xl-feedback xl-feedback--success', text: `Ditambahkan: ${cases.length} skenario data; pada data contoh, ${Object.keys(first.cells).length} sel hasil dan ${(first.messages || []).length} pesan dicatat sebagai hasil harapan.` }));
      ['ltitle', 'ltask', 'lentry', 'lstarter', 'lsolution', 'ldata0', 'ldata1', 'ldata2', 'lhint1', 'lhint2', 'lhint3'].forEach((k) => { f[k].value = ''; });
    }
    function savePack(downloadOnly) {
      clear(status); draft.title = f.ptitle.value.trim(); draft.author = f.pauthor.value.trim();
      const pack = { format: K.FORMAT, version: 1, id: slug(draft.title), title: draft.title, ...(draft.author ? { author: draft.author } : {}), lessons: draft.lessons };
      const v = K.validatePack(pack);
      if (!draft.title) { status.append(h('div', { class: 'xl-error', text: 'Judul paket wajib.' })); return; }
      if (!v.ok) { status.append(h('div', { class: 'xl-error' }, h('ul', null, v.errors.slice(0, 8).map((e) => h('li', { text: e }))))); return; }
      if (downloadOnly) { download(`paket-${pack.id}.json`, K.toJson(pack), 'application/json'); return; }
      if (!persistPack(pack)) { status.append(h('div', { class: 'xl-error', text: 'Penyimpanan peramban penuh atau dimatikan.' })); return; }
      draft = { title: '', author: '', lessons: [] }; closeDialog();
      A.setFeedback(`Paket "${pack.title}" tersimpan dan tampil di Level 8.`, 'success');
    }
  }

  function mount() {
    $('xlDialogClose').addEventListener('click', closeDialog);
    $('xlPlacementBtn').addEventListener('click', openPlacement);
    $('xlReviewBtn').addEventListener('click', openReview);
    $('xlPackBtn').addEventListener('click', () => openPacks('list'));
    $('xlExportProgress').addEventListener('click', exportProgress);
    $('xlImportProgress').addEventListener('click', () => $('xlFileInput').click());
    $('xlFileInput').addEventListener('change', (e) => { const f = e.target.files && e.target.files[0]; if (f) importProgressFile(f); e.target.value = ''; });
    $('xlRecap').addEventListener('click', openRecap);
    $('xlExportBas').addEventListener('click', exportBas);
    $('xlExportXlsx').addEventListener('click', exportXlsx);
    $('xlReport').addEventListener('click', openReport);
    refreshReviewBadge();
  }

  A.extras = { mount, refreshReviewBadge, openPlacement, openReview, openPacks, exportBas, basText, reportText };
})();
