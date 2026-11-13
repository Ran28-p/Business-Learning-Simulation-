# Laporan Hasil Uji

## Ringkasan hasil

| Pemeriksaan | Hasil |
|---|---:|
| Playwright penuh (`cd e2e && npm test`) | 145 lulus, 4 dilewati dari 149 |
| Tes fokus Accounting sticky + shell offline | 6 lulus |
| `scripts/ci-lint.mjs` | Lulus |
| `scripts/check-sw.mjs` | 5 service worker diperiksa; 0 error, 0 peringatan |
| `scripts/check-scripts.mjs` | 12 script di `<head>` diperiksa; 0 pelanggaran |
| Pemeriksaan whitespace pada berkas sumber yang disentuh | Lulus |

Empat tes visual portal dilewati karena tes visual memerlukan baseline eksplisit. Artefak Playwright sementara dibersihkan sebelum menjalankan ulang lint statis.

## Cakupan yang lulus

- E2E seluruh suite: navigasi portal, responsivitas dan tema, Game Hub, generator Excel, kursus VBA, cloud sync tiruan, dan aplikasi pengajar.
- Regresi header Accounting: header Worksheet dua baris tidak sticky; header tabel Jurnal satu baris tetap sticky.
- Shell offline kunjungan pertama: SPT, Accounting, Excel generator, Excel interaktif, dan SQL-PQ.
- Pemeriksaan statis: sintaks JS/MJS dan JSON, tautan HTML lokal, struktur CSS, konsistensi tarif PPN lintas-app, pemuatan dialog, daftar aset service worker, dan urutan script.
- Tes yang dijalankan sebelumnya dalam sesi ini: formulir aksesibilitas 212 lulus; UI Kuis Langsung 31 lulus; payroll TER 134 lulus; aturan Firebase 209 pemeriksaan lulus.

## Temuan dan batasan

- Pemeriksaan regulasi memberi peringatan: 41 entri aktif belum diverifikasi terhadap teks resmi dan 6 entri registri tidak digunakan. Ini bukan verifikasi akurasi hukum.
- `git diff --check` pada seluruh worktree menemukan trailing whitespace di perubahan yang sudah ada pada `apps/spt/formulir_spt/1771_induk.html` (baris 54–58, 80, dan 88). Berkas itu bukan bagian dari perubahan stabilisasi ini; pemeriksaan berkas sumber yang disentuh lulus.
- Tes cloud sync dan kuis menggunakan lingkungan tiruan. Belum ada uji Firebase nyata dengan guru dan dua siswa di perangkat berbeda.
- Belum diuji: perangkat fisik lintas-browser, pembaca layar, Lighthouse, visual baseline, cetak/PDF, pembaruan service worker di staging, serta uji pengguna.

## Kesimpulan

Tes otomatis yang tersedia lulus untuk cakupan lokal ini, dengan empat tes visual dilewati. Hasil ini tidak menggantikan pemeriksaan manual dan eksternal di atas; rilis produksi masih memerlukan verifikasi tersebut serta tinjauan regulasi oleh ahli.

---

# Laporan Hasil Uji — putaran Tahap 2–9 (r150)

| Pemeriksaan | Hasil |
|---|---|
| `node scripts/check-all.mjs` (10 guard + 20 tes Node/jsdom) | 30 pemeriksaan lulus |
| `npm test` apps/spt, apps/accounting, apps/sql-pq, apps/excel | Semua lulus |
| `tests/test-pengajar-ui.mjs` (baru) | 27 lulus |
| `tests/test-portal-startguide.mjs` (baru) | 8 lulus |
| `tests/test-csp-privacy-guards.mjs` (baru) | 35 lulus |
| `tests/test-regulasi.mjs` / `tests/test-analytics.mjs` | 56 / 141 lulus |
| `scripts/check-csp.mjs`, `scripts/check-privacy.mjs` | Lulus (17 halaman) |
| `git diff --check` pada `1771_induk.html` | Trailing whitespace dibersihkan (hanya spasi akhir baris yang berubah) |

## Belum dijalankan (tidak ada Chromium di lingkungan ini)

- Playwright penuh setelah perubahan ini, termasuk `e2e/csp.spec.mjs` (baru) dan tes e2e portal yang mungkin terpengaruh panduan "Baru mulai?".
- Lighthouse, baseline visual, Firebase nyata, perangkat fisik, pembaca layar, cetak/PDF, service worker di staging, uji pengguna.
- Verifikasi isi 41 regulasi aktif oleh ahli.

## Yang harus dicek manual lebih dulu

1. Login email-link dan Kuis Langsung dengan DevTools → Console terbuka (CSP bisa memblokir sesuatu yang tidak terlihat dari kode).
2. Portal dalam kondisi baru (tanpa progres): panduan tampil, tidak menutupi modul, tidak ada scroll horizontal di HP.
3. Ruang Pengajar: unggah campuran berkas valid/rusak/lama; tabel bisa digulir dengan keyboard.
