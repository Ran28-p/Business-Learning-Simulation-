# QA akhir (versi 136)
| Cek | Hasil |
|---|---|
| Tes Node | 31 file, 0 gagal |
| ci-lint | lulus |
| Rules Firebase | 209 lulus, 0 gagal |
| Playwright E2E | 138 lulus (browser: Chromium 1243 via symlink; Playwright 1.55 meminta 1187) |
| Overflow 360/390/430/768/1024/1366/1440, light+dark | 0 (1 temuan di Accounting 1024px diperbaiki) |
| pageerror | 0 |
Belum diuji: login Firebase asli, Kuis Langsung lintas perangkat, ekspor dokumen di perangkat Android sungguhan.

## Putaran 137
| Cek | Hasil |
|---|---|
| Tes Node | 31 file, 0 gagal |
| ci-lint · Rules Firebase | lulus · 209 lulus |
| Overflow 7 halaman × 7 lebar × 2 tema | 0; pageerror 0 |
| E2E Playwright | 137 lulus, 1 gagal pada run penuh (`gamehub-quiz` desktop). Diulang terpisah: 6/6, lalu 18/18 lulus. Dugaan: timing saat beban penuh (flaky), belum dibuktikan akar masalahnya |
| Nav portal | klik "Progres" → aktif benar, judul tidak tertutup header (390 dan 1440) |

## Putaran 140 (Phase 0 + a11y label/tabel)
Bukti putaran 136/137 di atas = historis. Hasil r140 lengkap di `current-test-baseline.md`: semua tes Node/lint/rules PASS (+ `test-a11y-forms.mjs` 169 lulus); E2E, visual, Firebase nyata, Android = BLOCKED/NOT RUN. Belum boleh disebut release-ready.
Perubahan: `aria-label` pada 77 input SPT statis + baris dinamis Lampiran II/III; `js/shared/a11y-tables.js` (scope + nama tabel) dimuat di Accounting; cache SW SPT `v25-a11y-labels-r140`, Accounting `v14-a11y-tables-r140`.

### r140 lanjutan — `BLSDialog`
`js/shared/bls-dialog.js` (confirm/alert/toast, role dialog, trap Tab, Escape, fokus kembali). 54 panggilan native dimigrasi di SPT, Accounting, Game Hub, Excel, portal. Tes baru `test-bls-dialog.mjs` (24 lulus); `ci-lint` kini menolak `confirm()/alert()` native dan memeriksa halaman memuat helper (diuji negatif). Semua tes Node/lint/rules PASS ulang. E2E tetap BLOCKED. Cache SW: portal v17, Excel v20.

### r142 — heading, landmark, tabel
Semua halaman utama (portal, 4 modul, pengajar, game-hub, 5 formulir SPT) kini punya landmark main, tepat satu heading level 1, tanpa lompatan level (dijaga `test-a11y-forms.mjs`, 212 lulus). Tag/CSS tidak diubah. Semua tes Node/lint/rules PASS ulang; E2E tetap BLOCKED. Cache SW: portal v18, SPT v26, Accounting v15, Excel v21, SQL-PQ v13.

### r143 — Phase 1 (token warna)
Lapis token `--ds-*` ditemukan sudah lengkap (light+dark). Ditambah `scripts/check-colors.mjs` (ratchet, diuji negatif) + `redesign/color-baseline.json` + `redesign/color-audit.md`; masuk CI bersama `ci-lint`. Tidak ada warna yang diganti (tak ada perubahan visual). Semua tes Node/lint/rules PASS; E2E BLOCKED.

### r144 — Phase 3 (motion) + validasi service worker
- Audit: token durasi/easing sudah ada (`--ds-dur*`, `--ds-ease*`); reduced-motion global di `css/design-system.css` + `responsive-foundation.css`; 0 `transition: all`; 6 transisi properti layout (bar progres kecil, sidebar SPT, bar chart) dan 2 animasi infinite (indikator status/spinner) — **didokumentasikan, tidak diubah** (menghindari perubahan visual tanpa baseline).
- `scripts/check-motion.mjs`: A) tanpa `transition: all`; B) halaman ber-motion wajib terlindung reduced-motion; C) JS tanpa `behavior:'smooth'` literal; ratchet layout/infinite/hover (baseline `redesign/motion-baseline.json`). Semua diuji negatif.
- 4 tombol `.ds-btn--*` + `.ds-portal-link/.ds-theme-btn` hover dibungkus `@media (hover: hover)` (tak ada hover lengket di layar sentuh). 5 pemanggilan `scrollIntoView/scrollTo` smooth kini memeriksa `prefers-reduced-motion`.
- `scripts/check-sw.mjs`: entri precache harus ada di disk, CACHE_NAME unik. Temuan: SW SPT/Accounting/Excel/SQL-PQ hanya precache sebagian aset halaman (49 aset dicache saat dipakai) → buka offline pertama kali bisa kurang lengkap; belum diubah (menambah ukuran instal), kandidat Phase 8.
- Cache SW dinaikkan: portal v19, SPT v27, Accounting v16, Excel v22, SQL-PQ v14. Semua tes Node/lint/rules PASS; E2E BLOCKED.

### r145 — Phase 8 (performa & service worker, bagian tanpa browser)
- **Peta pemuatan:** hanya `theme.js` (cegah kedip tema) yang sah sinkron di `<head>`. Script sinkron di head yang lain: `intro.js` (CDN), `pdf-export.js`, `bls-dialog.js` → diberi `defer` (inline script hanya memasang handler klik dan memeriksa `introJs` saat runtime, jadi aman). Skrip akhir `<body>` tidak diubah (tidak memblokir render awal; urutan dependensi dipertahankan).
- `scripts/check-scripts.mjs` (CI): script `<head>` selain `theme.js` wajib `defer/async/module` (diuji negatif).
- **Precache lengkap:** 49 aset yang dimuat `index.html` (SPT 19, SQL-PQ 21, Excel 6, Accounting 3) ditambahkan ke `APP_SHELL_LOCAL`; `check-sw.mjs` kini menjadikan kelengkapan + keberadaan file sebagai error. Kunjungan pertama kini bisa penuh offline *secara desain* — belum diuji di browser/offline nyata.
- Cache SW: portal v20, SPT v28, Accounting v17, Excel v23, SQL-PQ v15. Semua tes Node/lint/rules/guard PASS; E2E, visual regression, responsif, offline nyata: BLOCKED/NOT RUN.
- Tidak dilakukan (risiko tanpa browser): lazy-load `exceljs.min.js` (947 KB; ekspor jadi async + risiko ekspor offline), `defer` pada skrip akhir body.

### r147 — hasil Tahap A (lokal, dilaporkan Ran)
E2E Playwright: 138/139 lulus (dialog-a11y lulus). 1 gagal `gamehub-quiz` esai: bukan masalah timing — `#lq-editor .lq-q` tetap 20 karena ganti mode kini memunculkan `BLSDialog.confirm` yang tidak diklik spec (dulu dialog native di-accept otomatis). Perbaikan: spec mengklik `.bls-dialog__btn--ok`/`.bls-dlg__btn--ok`. **Perlu dijalankan ulang di lokal.**
Belum terbukti (jangan dicatat sebagai lulus): skor Lighthouse (laporan menyebut "estimasi", bukan pengukuran), uji offline kunjungan pertama di browser (laporan hanya merujuk `check-sw`, pemeriksaan statis), screenshot baseline (tidak dilampirkan).

### r148 — Tahap A ditutup + Tahap B (portal)
**Tahap A (dilaporkan Ran):** E2E 139/139 hijau setelah perbaikan spec esai. Lighthouse (Perf 98, A11y/BP/SEO 100), uji offline portal+Accounting, dan baseline screenshot dilaporkan terpenuhi. Catatan bukti: laporan menyebut metode offline secara umum dan artefak screenshot tidak dilampirkan; angka Lighthouse bulat sempurna — simpan keluaran aslinya (file JSON/HTML Lighthouse) sebagai pembanding.
**Tahap B (portal):** (1) banner "Lanjutkan sesi terakhir" dipindah ke paling atas (tersembunyi bila belum ada sesi; ID tetap); (2) banner Game Hub (untuk pengajar) dipindah setelah Modul belajar, sehingga siswa melihat Lanjutkan → Modul lebih dulu; isi `index.html` identik, hanya urutan; (3) `#e9b949` → `var(--ds-gold-bright)` di `portal.css`, `game-hub/css/style.css`, `live.css` (token konstan lintas tema → tampilan identik; baseline warna 465 → 449); (4) tes baru `test-portal-structure.mjs` (29) + spec visual `e2e/portal-visual.spec.mjs` (opsional, `VISUAL=1`). Cache portal v21.
Belum: perbandingan visual nyata (jalankan baseline pada ZIP _147 dulu, lalu bandingkan dengan _148).

### r149 — Phase 4–7 + F (dikerjakan tanpa verifikasi browser, atas permintaan Ran)
Detail perubahan, risiko, dan cara uji per item: **`redesign/CHECKLIST-uji.md`**. Ringkas:
- **B Portal:** banner Lanjutkan di atas + fallback dari progres tersimpan; Game Hub setelah Modul; token `--ds-white/--ds-black/--ds-gold-bright`.
- **C1 SPT:** `formulir-steps.js` (navigasi langkah + badge isian terisi) dan `table-scroll.js` (tabel formulir bisa digulir di HP).
- **C2 Accounting:** `cycle-stepper.js` (panel siklus), header tabel sticky, 131 style inline → kelas utilitas.
- **D Excel/SQL-PQ:** `mobile-tabs.js` (tab di layar kecil), formula bar hanya-baca pada grid Excel interaktif. ExcelJS lazy-load ditunda.
- **E Game Hub/Pengajar:** tidak ada perubahan layout (tanpa baseline visual); hanya token warna + hover guard.
- **F:** 86 `:hover` dibungkus `@media (hover: hover)` (skrip `scripts/guard-hover.mjs`, kesetaraan aturan diverifikasi otomatis; ratchet hover kini 0); landmark `faktur_bupot`; toast sukses simpan SPT; warna hardcoded 449 → 361.
- Tes baru: `test-ui-helpers.mjs` (17), `test-portal-structure.mjs` (29). Guard hijau; SPT/Accounting/SQL-PQ/Excel/`tests/*.mjs` hijau. **E2E belum dijalankan setelah r149.** Cache: portal v22, SPT v29, Accounting v18, Excel v24, SQL-PQ v16.

## Putaran r150 — Tahap 2–9 (stabilisasi lanjutan, tanpa peramban)

Semua di bawah ini diverifikasi hanya dengan Node/jsdom. **Playwright, Lighthouse, dan peramban nyata belum dijalankan.** Rincian: `CHECKLIST-uji.md`.

- **2 CI:** `lighthouserc.json` + `lighthouse.yml` (belum syarat deploy), `visual-baseline.yml` (manual), `scripts/check-all.mjs`; `ci-deploy.yml` menjalankan guard/tes baru dan tidak lagi membiarkan run PR membatalkan deploy `main`.
- **3 Redesign:** hanya yang bisa dijangkau tanpa baseline visual — wadah tabel Pengajar bisa digulir keyboard, kolom nama menempel di ≤700px. Redesign visual lanjutan ditunda.
- **4 Utang teknis:** trailing whitespace `1771_induk.html` dibersihkan; daftar sumber rujukan regulasi dipakai bersama (`SUMBER_RUJUKAN`). Migrasi 361 warna ke token **sengaja ditunda** (risiko mode gelap tanpa baseline visual).
- **5 Regulasi:** flag `dipantau` untuk 6 entri tanpa rujukan; `scripts/regulasi-review-pack.mjs` → `docs/TINJAUAN-REGULASI.md`. Tidak ada regulasi yang diverifikasi; 41 aktif masih menunggu ahli.
- **6 Belajar:** panduan "Baru mulai?" di portal (hanya selama belum ada modul dimulai).
- **7 Pengajar:** status impor (alasan penolakan terkelompok, rekap >14 hari), penjelas CSV, toast, penanda membaca. Kontrak ID/teks lama untuk e2e dipertahankan.
- **8 Privasi/CSP:** CSP `<meta>` di 17 halaman (dihitung `check-csp.mjs`), `check-privacy.mjs`, `e2e/csp.spec.mjs`, `docs/PRIVASI-DAN-KEAMANAN.md`. `'unsafe-inline'` masih ada (10 blok inline + 144 handler).
- **9 Dokumentasi:** `docs/CI-DAN-KUALITAS.md`, bagian CI dan keamanan di `ARCHITECTURE.md`, perintah baru di `README.md`.
- Cache: portal v23, SPT v31, Accounting v20, Excel v26, SQL-PQ v17 (semua `-ui-r150`).
