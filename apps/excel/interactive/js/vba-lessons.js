/* vba-lessons.js — kurikulum Belajar VBA Interaktif (5 level, 23 pelajaran, 6 studi kasus).
 * Skrip biasa; menempel ke globalThis.VBALessons. Tiap pelajaran memuat materi, contoh yang bisa dijalankan,
 * tugas, 3 tingkat petunjuk, solusi referensi, kuis, serta pembuat data uji + hasil yang diharapkan.
 * Semua solusi referensi diuji otomatis (tests/test-vba-course.mjs). */
(function (g) {
  'use strict';

  const REGIONS = ['Jawa Barat', 'Jabodetabek', 'Bali', 'Jawa Tengah', 'Sumatera Utara', 'Jawa Timur', 'Kalimantan Timur'];
  const PRODUCTS = [['Mouse nirkabel', 125000], ['Papan ketik', 250000], ['Hub USB-C', 180000], ['Headset', 275000], ['Webcam HD', 350000], ['Monitor 24 inci', 1450000]];
  const CANON5 = [['Jawa Barat', 'Mouse nirkabel', 3, 125000], ['Jabodetabek', 'Papan ketik', 2, 250000], ['Bali', 'Hub USB-C', 4, 180000], ['Jawa Tengah', 'Mouse nirkabel', 1, 125000], ['Bali', 'Papan ketik', 3, 250000]];
  const CANON7 = CANON5.concat([['Jawa Timur', 'Headset', 2, 275000], ['Sumatera Utara', 'Monitor 24 inci', 1, 1450000]]);
  const HEAD = ['Wilayah', 'Produk', 'Jumlah', 'Harga Satuan', 'Total', 'Status'];

  const fixedRng = (a) => () => { a = (a * 1664525 + 1013904223) % 4294967296; return a / 4294967296; };
  const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];
  const between = (rng, a, b) => a + Math.floor(rng() * (b - a + 1));
  const total = (r) => r[2] * r[3];
  const rupiah = (n) => `Rp${n.toLocaleString('id-ID')}`;

  function randRows(rng, n) {
    const rows = [];
    for (let i = 0; i < n; i++) { const p = pick(rng, PRODUCTS); rows.push([pick(rng, REGIONS), p[0], between(rng, 1, 6), p[1]]); }
    return rows;
  }
  // memastikan ketiga tingkat total (<500rb, 500rb–<1jt, >=1jt) muncul
  function tiered(rng, n) {
    const rows = randRows(rng, n);
    rows[0] = [rows[0][0], 'Mouse nirkabel', 1, 125000];
    rows[1] = [rows[1][0], 'Papan ketik', 2, 250000];
    rows[2] = [rows[2][0], 'Monitor 24 inci', 1, 1450000];
    return rows;
  }
  const withTotals = (rows) => rows.map((r) => [r[0], r[1], r[2], r[3], total(r)]);
  const sheetData = (rows) => ({ sheets: { Data: [HEAD].concat(rows) } });
  const sizeOf = (spec) => spec.sheets.Data.length - 1;
  const dataRows = (spec) => spec.sheets.Data.slice(1);
  const cellsFor = (spec, fn) => { const o = {}; dataRows(spec).forEach((r, i) => { const v = fn(r, i); if (v !== undefined) Object.assign(o, v); }); return o; };
  const komisiOf = (t) => (t >= 1000000 ? t * 0.05 : t >= 500000 ? t * 0.02 : 0);
  const zonaOf = (w) => (w === 'Jabodetabek' ? 'Zona 1' : ['Jawa Barat', 'Jawa Tengah', 'Jawa Timur'].includes(w) ? 'Zona 2' : ['Bali', 'Sumatera Utara'].includes(w) ? 'Zona 3' : 'Zona 4');
  const rgb = (r, g2, b) => r + g2 * 256 + b * 65536;
  function pph(pkp) {
    if (pkp <= 0) return 0;
    const L = [[60e6, 0.05], [250e6, 0.15], [500e6, 0.25], [5e9, 0.30], [Infinity, 0.35]];
    let prev = 0; let t = 0;
    for (const [cap, rate] of L) { if (pkp > prev) t += (Math.min(pkp, cap) - prev) * rate; prev = cap; }
    return t;
  }

  const LEVELS = [
    { id: 1, name: 'Dasar VBA', blurb: 'Prosedur, variabel, sel, dan interaksi pengguna.' },
    { id: 2, name: 'Perulangan', blurb: 'Memproses banyak baris dengan For dan Do.' },
    { id: 3, name: 'Kondisi', blurb: 'If, ElseIf, Select Case, And/Or.' },
    { id: 4, name: 'Fungsi, Teks & Larik', blurb: 'Function, string, larik, dan rumus dari VBA.' },
    { id: 5, name: 'Studi Kasus', blurb: 'Masalah kerja nyata: rekap, penggajian, pajak, validasi, laporan.' },
    { id: 6, name: 'Lanjutan', blurb: 'Tanggal, matriks, teks, galat, Dictionary, dan kinerja.' },
    { id: 7, name: 'Kasus Pajak & Akuntansi', blurb: 'Penyusutan, pinjaman, piutang, rekonsiliasi, PPN, PPh 21, stok, konsolidasi.' },
    { id: 8, name: 'Paket Pengajar', blurb: 'Latihan dari berkas paket yang Anda impor.', dynamic: true },
  ];

  const LESSONS = [];
  const KINDS = ['code', 'debug', 'refactor', 'predict', 'parsons'];
  function register(list) {
    list.forEach((l) => { if (!l.kind) l.kind = 'code'; LESSONS.push(l); });
    LESSONS.sort((x, y) => x.level - y.level); // sort stabil: urutan dalam level mengikuti urutan pendaftaran
  }

  g.VBALessons = {
    LEVELS, LESSONS, KINDS, HEAD, rupiah, pph, register,
    helpers: { pick, between, total, randRows, tiered, withTotals, sheetData, sizeOf, dataRows, cellsFor, komisiOf, zonaOf, rgb, pph, fixedRng, CANON5, CANON7, HEAD, PRODUCTS, REGIONS },
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
