# Keterbatasan
- Sidebar portal, skeleton loader, tooltip/dropdown baru, dan redesain tata letak per-modul (SPT, Accounting, Excel, SQL, Game Hub, Pengajar) tidak dibuat; fitur lama berfungsi dan tidak dirombak demi menjaga stabilitas.
- Achievement/XP hanya yang sudah ada datanya; tidak ada sistem reward baru.
- Google Fonts tetap dimuat sebagai peningkatan (fallback font sistem ada).
- `@view-transition` hanya aktif di browser yang mendukung.
- ~~±77 input formulir SPT belum berlabel~~ → selesai r140 (aria-label; tes `test-a11y-forms.mjs`).
- `theme-color` mengikuti sistem, bukan tombol tema manual.

## Tambahan (137)
- Portal memakai navigasi bagian sticky, bukan sidebar kiri: sidebar tetap pada 1440px bertabrakan dengan konten tengah.
- Toast baru, dropdown baru, skeleton loader, empty state seragam: tidak dibuat (belum ada tempat pakai; kode tak terpakai dihindari).
- Fase 4–6 hanya penyempurnaan angka/tabel/sentuh. Tata letak per-modul tidak dirombak.

## Tambahan (140)
- E2E Playwright, screenshot baseline, tes viewport: BLOCKED di sandbox (Chromium tidak terpasang).
- `confirm()/alert()` native sudah diganti `BLSDialog` (r140, dijaga `ci-lint`). Belum diverifikasi di browser nyata: e2e Game Hub disesuaikan (klik `.bls-dlg__btn--ok`) tapi belum dijalankan.
- Akibat migrasi: beberapa handler Accounting kini `async` (tunggu konfirmasi); `alert` bukan lagi memblokir, jadi kode setelahnya berjalan tanpa menunggu kecuali yang memakai `.then`.
- `a11y-tables.js` kini juga di SPT utama, faktur_bupot, pengajar, Excel interaktif; tabel formulir SPT lampiran belum; nama tabel Accounting diambil heuristik dari judul terdekat, bukan caption manual.
- Heading/landmark diperbaiki r142 lewat atribut ARIA (`aria-level`, `role=main`, `role=heading`) tanpa mengubah tag/CSS; `faktur_bupot` belum punya landmark main. Pesan sukses belum memakai `BLSDialog.toast`.
- Hover: 86 aturan `:hover` masih tanpa `@media (hover: hover)` (dikunci ratchet); transisi layout (sidebar SPT, bar progres) dan 2 animasi infinite dipertahankan sampai ada baseline visual.
- Precache SW kini lengkap (r145, dijaga `check-sw`), tetapi perilaku offline kunjungan pertama belum diuji di browser nyata. `exceljs.min.js` (947 KB) tetap dimuat sinkron di akhir body Excel.
- r149: semua perubahan UI Tahap B–F belum diuji di browser (lihat `CHECKLIST-uji.md`). `apps/game-hub/css/style.css` tidak dimuat halaman mana pun (kemungkinan berkas mati). Footer `faktur_bupot` berada di dalam `role=main`.
- r150: CSP `<meta>` belum pernah dijalankan di peramban; daftar host Firebase (`connect-src`, `frame-src`) disusun dari kode dan dokumentasi SDK 9.6.1, bukan dari pengamatan lalu lintas. `'unsafe-inline'` masih diperlukan (10 blok `<script>` inline, 144 atribut handler). `frame-ancestors`/`report-uri` tidak didukung `<meta>`.
- r150: `e2e/csp.spec.mjs`, `lighthouse.yml` dan `visual-baseline.yml` belum pernah dijalankan. Ambang Lighthouse adalah tebakan awal. Panduan "Baru mulai?" di portal tampil pada kondisi tanpa progres sehingga dapat memengaruhi tes e2e portal yang ada; belum dijalankan.
- r150: 361 warna hardcoded belum dimigrasi (ditunda sampai ada baseline visual). `apps/game-hub/css/style.css` masih tidak dimuat halaman mana pun (kandidat dihapus).
- r150: 41 regulasi aktif belum diverifikasi dari teks resmi; `docs/TINJAUAN-REGULASI.md` hanya daftar kerja. Belum ada tombol hapus data akun di aplikasi dan belum ada peringatan "gunakan data fiktif" di formulir SPT (`docs/PRIVASI-DAN-KEAMANAN.md`).
