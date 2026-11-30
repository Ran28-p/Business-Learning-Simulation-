# Portal Belajar — Business Learning Simulator

Portal statis untuk latihan bisnis, pajak, akuntansi, Excel, SQL, dan Power Query. Aplikasi menggunakan HTML, CSS, dan JavaScript murni; tidak ada proses build atau backend API aplikasi.

| Modul | Folder | URL Lokal |
|---|---|---|
| **Simulator SPT Pajak** | `apps/spt/` | `http://localhost:8000/apps/spt/` |
| **Accounting Simulator** | `apps/accounting/` | `http://localhost:8000/apps/accounting/` |
| **Excel Formula Practice** | `apps/excel/` | `http://localhost:8000/apps/excel/` |
| **Belajar VBA Interaktif** | `apps/excel/interactive/` | `http://localhost:8000/apps/excel/interactive/` |
| **SQL & Power Query Simulator** | `apps/sql-pq/` | `http://localhost:8000/apps/sql-pq/` |
| **Kuis Langsung** | `apps/game-hub/` | `http://localhost:8000/apps/game-hub/` |
| **Ruang Pengajar** | `apps/pengajar/` | `http://localhost:8000/apps/pengajar/` |

## Persiapan

- **Browser modern** terbaru: Chrome, Edge, Firefox, atau Safari.
- **Server HTTP statis** (pilih satu):
  - **Python 3.8+** → `python -m http.server 8000` (Windows: `py -m http.server 8000`)
  - **Node.js 20+** → `npx serve .`

> **Penting:** Jangan membuka file HTML langsung via `file://`. Service worker, ES module, `fetch`, dan WebAssembly memerlukan origin HTTP/HTTPS.

## Cara Menjalankan

1. Buka terminal di folder root repositori ini.
2. Jalankan salah satu perintah server di atas.
3. Buka browser ke `http://localhost:8000` — Anda akan melihat halaman **Portal Belajar**.
4. Untuk mengakses modul tertentu langsung, gunakan URL di tabel di atas.

## Tutorial Penggunaan

### 1. Masuk Portal
- Di halaman portal, klik **Masuk dengan Email** untuk login via magic link Firebase, atau pilih **Lanjutkan sebagai Tamu** untuk mencoba tanpa akun.
- Mode tamu menyimpan progres hanya di browser ini (localStorage).

### 2. Memilih & Menjalankan Simulasi
- Dari portal, klik kartu modul yang ingin dipakai. Setiap modul membuka halaman sendiri.
- **Navigasi antar modul:** Gunakan tombol **← Portal** di pojok kiri atas setiap modul untuk kembali ke hub.
- **Panduan singkat tiap modul:**
  - **SPT Pajak:** Isi form SPT Tahunan Badan 1771, lampiran, kerjakan kuis modul pajak, dan jelajahi Tax Career.
  - **Accounting:** Buat jurnal, invoice, dan hitung PPN; lihat laporan laba rugi & neraca.
  - **Excel Formula:** Latihan rumus Excel (SUM, VLOOKUP, IF, dll.) dengan dataset penjualan realistis.
  - **VBA Interaktif:** 46 pelajaran VBA dengan editor, debugger, dan penilaian otomatis (studi kasus pajak/akuntansi).
  - **SQL & Power Query:** Tulis query SQLite di browser, buat dataset, dan simulasi transformasi Power Query.
  - **Kuis Langsung:** Mode **Guru** buat kuis & share kode ruang; mode **Siswa** masuk via kode. Bisa pakai Firebase (online) atau mode lokal (satu perangkat).
  - **Ruang Pengajar:** Seret/muat file rekap peserta (CSV/Excel) → analisis langsung di browser, tanpa unggah ke server.

### 3. Menyimpan & Memindahkan Progres
- Buka panel **Progres Saya** di portal (ikon grafik/chart di header).
- **Ekspor Progres** → mengunduh satu file JSON berisi progres semua modul (untuk backup atau pindah perangkat).
- **Impor Progres** → pilih file JSON, lalu pilih mode **Gabungkan** (merge) atau **Timpa** (replace). Cadangan lengkap dari Simulator SPT juga diterima.
- **Unduh Rekap (PDF)** → membuat ringkasan belajar sebagai PDF. **Catatan:** PDF ini bukan sertifikat resmi; datanya berasal dari browser peserta dan tidak diverifikasi.

### 4. Mode Offline
- Setelah kunjungan pertama, service worker menyimpan aset lokal sehingga portal dan 4 simulator (SPT, Accounting, Excel, SQL-PQ) bisa dibuka offline.
- Fitur yang butuh jaringan: login Firebase, Kuis Langsung mode online, sinkronisasi cloud progres.

## Arsitektur ringkas

\\	ext
.
├── index.html                      # Portal login dan hub aplikasi
├── sw.js                           # Service worker portal
├── css/                            # Style bersama (design system)
├── js/                             # Auth, portal, komponen bersama
├── scripts/                        # Guard & utilitas CI (lint, cek warna, motion, CSP, privacy, Firebase Rules, dll.)
├── vendor/                         # Library browser yang divendor
├── apps/
│   ├── accounting/                 # Engine, generator, UI, tax workspace
│   ├── excel/                      # Spreadsheet engine, latihan, export, tests
│   ├── sql-pq/                     # SQL/WASM, Power Query engine, kurikulum
│   ├── spt/                        # Shell SPT, form, modul pajak, Tax Career
│   ├── game-hub/                   # Kuis Langsung
│   └── pengajar/                   # Analisis rekap peserta lokal
├── database.rules.json             # Firebase Realtime Database Rules (deploy manual, lihat SECURITY.md)
├── firebase.json                   # Menunjuk ke database.rules.json untuk Firebase CLI
├── SECURITY.md                     # Model ancaman & konfigurasi Firebase
├── Documentation/                  # Dokumentasi internal (arsitektur, changelog, panduan, dsb.)
└── .github/workflows/              # CI dan deploy GitHub Pages
\
Portal dan empat simulator memiliki service worker untuk cache aset lokal setelah kunjungan pertama.
Fitur yang membutuhkan Firebase atau aset eksternal yang belum tersimpan tetap memerlukan jaringan.
Manifest PWA saat ini hanya tersedia di \pps/spt\.

---

**Butuh panduan pengembang / test / deployment?** Lihat [\Documentation/\](Documentation/) untuk:
- \CI-DAN-KUALITAS.md\ — daftar lengkap perintah test, lint, guard, dan alur CI/CD
- \PEMELIHARAAN-MATERI.md\ — jadwal verifikasi regulasi & materi
- \PANDUAN-PELAJARAN-VBA.md\ — detail 46 pelajaran VBA Interaktif
- \PRIVASI-DAN-KEAMANAN.md\ — audit privasi Tahap 8
- \ARCHITECTURE.md\ / \CHANGELOG-MATERI.md\ / \design.md\ — arsitektur detail & riwayat perubahan
