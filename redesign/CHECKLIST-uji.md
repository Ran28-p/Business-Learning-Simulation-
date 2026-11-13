# Checklist uji & risiko — putaran r149 (dikerjakan tanpa verifikasi browser)

Semua perubahan di bawah **lulus tes Node/jsdom, lint, dan guard otomatis** (SPT, Accounting 8300+, SQL-PQ, Excel, `tests/*.mjs`, `check-*`), tetapi **belum dilihat/diuji di browser**. Urutkan pengujian dari risiko tertinggi. Tiap butir: *apa yang berubah → cara uji → bila gagal (dampak) → cara mundur*.

Persiapan: `cd e2e && npm i && npx playwright install chromium`. Hapus data situs & service worker lama di browser (Application › Clear storage) sebelum uji, agar cache v-baru terpasang.
Baseline visual: `VISUAL=1 npx playwright test portal-visual --update-snapshots` pada ZIP `_147`, lalu bandingkan setelah memasang ZIP ini.

---
## 🔴 Risiko TINGGI (uji dulu)

### 1. Pembungkus `@media (hover: hover)` — 86 aturan di 17 file CSS (`scripts/guard-hover.mjs`)
- **Ubah:** semua `:hover` kini hanya berlaku di perangkat dengan hover. Kesetaraan aturan diverifikasi otomatis (selektor+deklarasi identik; hanya dibungkus).
- **Uji:** desktop — hover tombol, kartu modul, tab, menu di semua app masih berubah tampilan. HP/emulator sentuh — tidak ada hover "lengket" setelah tap.
- **Bila gagal:** efek hover hilang di desktop (kosmetik) atau dropdown yang dibuka lewat `:hover` tidak muncul di sentuh (fungsi!). Cari menu/tooltip berbasis `:hover` tanpa `:focus`.
- **Mundur:** salin file CSS dari ZIP `_148`. (Skrip bisa dijalankan ulang per file.)

### 2. Tabel sticky header + `max-height` di Accounting (`.table-responsive`, `css/styles.css` bagian akhir)
- **Ubah:** semua `.table-responsive` kini `max-height: min(70vh,640px)` + scroll sendiri; `thead` satu-baris menempel (selektor `:has()`).
- **Uji:** Jurnal, Buku Besar, Neraca Saldo, Worksheet (header 2 baris → tidak menempel, normal), Laporan, Persediaan, daftar faktur; **cetak/PDF** laporan & invoice (aturan `@media print` mereset); HP 360px.
- **Bila gagal:** tabel terpotong/ada scroll ganda; header tertimpa; cetak terpotong. Peramban lama tanpa `:has()` → header tidak menempel saja (aman).
- **Mundur:** hapus blok "Tabel panjang" di akhir `apps/accounting/css/styles.css`.

### 3. Style inline → kelas utilitas di Accounting (131 tempat; `u-text-right`, `u-text-center`, `u-text-light`, `u-bold`, `u-fw-600`, `u-fs-75`, `u-mt-16`, `u-va-bottom`)
- **Ubah:** `style="text-align:right"` dll. jadi kelas ber-`!important` (setara kekuatan inline). Dilewati: `ui.js`, `components.js`, `taxUI.js`, `taxUI/invoice-list.js` (ada pembangkit dokumen/print).
- **Uji:** laporan keuangan (laba rugi, neraca, arus kas), Kartu Persediaan, evaluasi/skor, modeManager (panel mode), validasi; **ekspor PDF & cetak** (pdf-export menyalin stylesheet ke iframe — pastikan angka tetap rata kanan).
- **Bila gagal:** angka tidak rata kanan / warna redup hilang di PDF. Jika ada template yang dirender di dokumen tanpa `styles.css` → kelas tidak berlaku.
- **Mundur:** pulihkan file JS Accounting dari ZIP `_148` (`financialReports.js`, `inventoryCardPage.js`, `taxPages.js`, `pages.js`, `modeManager.js`, `scoringEngine.js`, `validationEngine.js`, `worksheet.js`, `index.html`).

### 4. Tab mobile Excel interaktif & SQL-PQ (`js/shared/mobile-tabs.js`)
- **Ubah:** di ≤820px (Excel) / ≤900px (SQL) panel jadi tab; panel disembunyikan dengan kelas (tidak dihapus dari DOM).
- **Uji:** HP/emulator 360px: ganti tab Pelajaran/Buku kerja/Editor VBA; SQL: Editor & hasil / Skema tabel; jalankan query dan lihat hasil muncul; **mode layar penuh editor SQL**; putar layar & ubah ukuran jendela (tab muncul/hilang); keyboard panah/Home/End.
- **Bila gagal:** panel penting tersembunyi tanpa jalan keluar; layar penuh editor tertutup; di desktop tab tampil keliru.
- **Mundur:** hapus atribut `data-mobile-tabs`/`data-tab-*` di `apps/excel/interactive/index.html` dan `apps/sql-pq/index.html` (helper tidak berbuat apa-apa tanpa atribut).

---
## 🟠 Risiko SEDANG

### 5. Formulir SPT: navigasi langkah + pembungkus tabel (`formulir-steps.js`, `js/shared/table-scroll.js`)
- **Ubah:** nav sticky "Induk · Lamp. I–IV" dengan badge jumlah isian terisi (membaca draf localStorage); semua tabel formulir dibungkus wadah gulir (min-width 520px).
- **Uji:** isi Induk → badge berubah; pindah lampiran; HP 360px (tabel digulir, bukan memanjang halaman); **cetak** formulir; Lampiran II/III (baris dinamis, tombol tambah baris), hitung otomatis tetap benar; margin negatif nav (`-30px`) pas dengan padding container.
- **Bila gagal:** nav menimpa judul/ada celah; tabel sempit di desktop; cetak ikut menampilkan nav (sudah `@media print` disembunyikan).
- **Mundur:** hapus dua `<script>` (table-scroll, formulir-steps) dari 5 halaman `1771_*.html`.

### 6. Excel interaktif: formula bar & seleksi sel (`apps/excel/interactive/js/app.js` + CSS)
- **Uji:** klik/panah antar sel → alamat (mis. `C3`) & isi tampil; sel kosong menampilkan "(kosong — diisi oleh makro)"; menjalankan makro VBA tetap mengisi E/F dan bar ikut benar; tab Data/Makro.
- **Bila gagal:** error JS saat `renderWorkbook`; fokus sel mengganggu editor makro.
- **Mundur:** hapus pemanggilan `setupFormulaBar()` di `init`.

### 7. Cycle stepper Accounting (`js/presentation/cycle-stepper.js`)
- **Uji:** buka Jurnal…Penutup → panel "Siklus akuntansi" muncul, langkah aktif tersorot; klik langkah berpindah halaman seperti sidebar; di Dashboard/Kasus/Evaluasi panel tersembunyi; dark mode; tema CSS variabel (`--bg-secondary`, dll.) benar.
- **Bila gagal:** panel muncul di halaman yang salah / tidak berpindah / tampak tak terstyle.
- **Mundur:** hapus `<script src="js/presentation/cycle-stepper.js">` di `apps/accounting/index.html`.

### 8. Portal: urutan bagian, kartu "Lanjutkan" memakai progres tersimpan
- **Ubah:** banner Lanjutkan di atas; banner Game Hub setelah Modul; bila tak ada sesi, modul dengan `lastActive` terbaru dipakai (fallback). `#fff`/`#000` → `--ds-white/--ds-black`, emas → `--ds-gold-bright`.
- **Uji:** pengguna baru (tak ada progres) → banner tersembunyi; setelah belajar di salah satu modul dan buka tab baru → banner "Lanjutkan" ke modul itu; klik tombol; dark mode; 360px; bandingkan screenshot baseline.
- **Bila gagal:** banner salah modul/selalu hilang (urutan muat `portal.js` sebelum `progress-aggregator.js` — sudah ditangani ulang saat `load`).

### 9. Migrasi `#fff/#000` → token di 16 CSS (91 tempat; `--ds-white`, `--ds-black` konstan)
- **Uji:** screenshot semua app light+dark. Nilainya identik secara teori; kegagalan hanya jika token tak termuat (halaman tanpa `design-system.css`).
- **Catatan:** `apps/game-hub/css/style.css` tidak terhubung ke halaman mana pun (kemungkinan berkas mati).

---
## 🟡 Risiko RENDAH

### 10. Landmark `main` `faktur_bupot` (`<div role="main">` membungkus konten + footer)
- Uji pembaca layar/ Lighthouse; footer ikut di dalam main (kosmetik semantik).
### 11. Toast untuk pesan sukses simpan formulir SPT (`script_formulir.js`)
- Uji: klik simpan → toast hijau 7 dtk, tidak memblokir; pesan multi-baris terbaca.
### 12. Precache SW: aset bersama baru + `interactive/` Excel ditambahkan
- Uji offline kunjungan pertama: SPT, Accounting, Excel (termasuk halaman interaktif), SQL-PQ. `check-sw` lulus, tetapi `cache.addAll` gagal total bila 1 URL 404 → cek tab Application › Service Workers tanpa error.
### 13. Header `defer`, `BLSDialog`, label a11y (dari putaran sebelumnya, sudah E2E hijau di _147)

---
## Tidak dikerjakan / perlu keputusan
- **Game Hub & Pengajar (mobile):** tinjauan statis: sudah ada media query 560px, `pointer: coarse`, dan pembungkus `.tr-table-wrap`. Tanpa screenshot saya **tidak mengubah layout**; hanya warna (token) dan hover guard. Lakukan uji nyata: **Kuis Langsung 1 guru + 2 siswa di perangkat berbeda** (Firebase), lobi→soal→papan peringkat di 360px.
- **ExcelJS lazy-load:** ditunda sesuai rencana (hanya setelah uji ekspor offline lulus).
- **Phase G (rilis):** E2E penuh, Lighthouse, matriks browser — jalankan setelah butir 1–9 di atas.

## Urutan uji yang disarankan
1 → 2 → 3 (CSS/visual, paling luas) → 4 → 5 → 7 → 6 → 8 → 12 → sisanya. Jalankan `cd e2e && npm test` setelahnya.
