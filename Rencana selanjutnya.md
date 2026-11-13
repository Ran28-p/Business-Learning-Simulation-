# Rencana Pengembangan Lanjutan (Tahap 10–18)


## Gelombang 1 — Buktikan dulu (wajib sebelum apa pun dirilis)

### Tahap 10 — Verifikasi di peramban nyata · M
Tujuan: mengubah "lulus di Node" menjadi "terbukti di Chromium dan perangkat".
1. **Selesai lokal sebelum perubahan Excel:** Playwright penuh lulus (168 tes; 4 tes visual dilewati karena baseline belum diaktifkan). Sesudah lazy-load ExcelJS, `payroll.spec.mjs` (9), `offline-shell.spec.mjs` (5), dan `privacy.spec.mjs` (3) lulus. Full suite perlu dijalankan lagi di CI.
2. **Menunggu:** jalankan `visual-baseline.yml` di GitHub Actions, lihat gambarnya, lalu minta persetujuan sebelum baseline dikomit dan `VISUAL=1` diaktifkan. Workflow lokal belum tersedia di GitHub.
3. **Selesai lokal, CI menunggu:** skor Lighthouse 7 halaman tercatat di `docs/CI-DAN-KUALITAS.md`. Workflow belum tersedia di GitHub; laporan CI juga memakai penyimpanan publik sementara, jadi audit lokal tidak mengunggah laporan.
4. Uji staging manual dengan DevTools → Console: login email-link, Kuis Langsung, sinkron cloud, dan pembaruan service worker (buka versi lama, lalu deploy baru).
5. Uji Firebase nyata: 1 guru + 2 siswa di perangkat berbeda (kunci jawaban tidak bocor, jawaban satu kali, skor hanya ditulis host).
6. Uji perangkat fisik: Android Chrome, iOS Safari, satu tablet; satu pembaca layar (NVDA atau TalkBack) pada portal dan Ruang Pengajar.

**Selesai bila:** e2e hijau tanpa tes dilewati selain yang disengaja; skor Lighthouse tercatat; tidak ada pelanggaran CSP di Console pada alur utama; daftar bug dari uji perangkat tertutup atau tercatat.
**Risiko:** CSP memblokir sesuatu yang tidak terlihat dari kode. Mitigasi: jika ada pelanggaran, perbaiki `scripts/check-csp.mjs` (sumber kebenaran), lalu `--write`.

### Tahap 11 — Tinjauan regulasi oleh ahli · L (berkelanjutan)
Tujuan: menurunkan 41 regulasi aktif yang belum bertingkat `teks-resmi`.
1. Kerjakan `docs/TINJAUAN-REGULASI.md` mulai Prioritas 1 (12 butir; teratas PMK 168/2023, PMK 81/2024, PMK 111/2025, PP 20/2026). Segarkan dengan `node scripts/regulasi-review-pack.mjs`.
2. Per butir: baca naskah resmi, cocokkan angka/tarif/pasal di materi, cek halaman evaluasi JDIH, lalu ubah `verifikasi` dan `terakhirDicek`; simpan naskah di `docs/sumber/`.
3. Bila materi salah: perbaiki materi/soal/pembahasan, jalankan `test-pembahasan-angka`, baru perbarui daftar.
4. Tambahkan ratchet: jumlah `teks-resmi` tidak boleh turun (pola seperti `check-knowledge`).
5. Tetapkan jadwal ulang tahunan (PMK PPh 21/TER, PMK tarif PPN) di `siklusCekBulan`.

**Selesai bila:** semua Prioritas 1 `teks-resmi`; target 25 regulasi teratas di kuartal berikutnya.
**Catatan:** ini penilaian profesional; tidak bisa diotomatiskan dan tidak boleh dianggap selesai oleh skrip.

## Gelombang 2 — Perketat keamanan dan privasi

### Tahap 12 — Hapus `'unsafe-inline'` dari `script-src` · L · implementasi selesai
`script-src` kini tidak mengizinkan `'unsafe-inline'`; penjaga mewajibkan nol blok skrip executable dan nol handler, termasuk markup dinamis dari JavaScript. Bootstrap tema tetap eksternal dan sinkron di `<head>`. Blok `application/json` tidak dihitung karena bukan kode executable.

**Validasi:** `node scripts/check-all.mjs` lulus 31 pemeriksaan; guard CSP lulus; Playwright penuh lulus 168 tes dan melewati 4 tes visual karena baseline belum diaktifkan. Uji staging/perangkat tetap perlu.

**Risiko:** tinggi di SPT (kode lama, handler dinamis dari `innerHTML`). Mitigasi: kerjakan per berkas, satu PR per modul.

### Tahap 13 — Privasi pengguna yang terlihat · M · implementasi kode selesai; gerbang staging/hukum terbuka
1. **Selesai:** tombol hapus data lokal dan cloud. Rules yang sudah ada membatasi tulis/hapus ke pemilik; simulator `check-firebase-rules` lulus.
2. **Selesai:** peringatan data fiktif pada formulir 1771.
3. **Selesai:** halaman kebijakan privasi pengguna.
4. **Selesai:** Google Fonts, Intro.js, dan SheetJS lokal; guard mengizinkan hanya Firebase.
5. **Menunggu pihak berwenang:** tinjauan UU PDP dan lisensi Intro.js sebelum distribusi komersial.

**Validasi lokal:** `node scripts/check-all.mjs` lulus 31 pemeriksaan; `node scripts/check-firebase-rules.mjs` lulus 216 assertion; Playwright lulus 168 tes, 4 tes visual dilewati; 3 uji browser privasi terarah lulus.

**Belum menjadi gerbang rilis:** uji hapus-data pada proyek Firebase staging dengan akun uji dan verifikasi kedua jalur benar-benar hilang. Simulator rules bukan pengganti uji nyata.

## Gelombang 3 — Kualitas pengalaman

### Tahap 14 — Redesign visual dan utang warna · L
Prasyarat: baseline visual (Tahap 10).
1. Migrasi 361 warna literal ke token, file demi file, dengan perbandingan visual terang dan gelap: `accounting/css/styles.css` (77) dulu, lalu `game-hub/quiz-theme.css` (20), `excel/style.css` (15), dst. Turunkan ratchet setiap kali.
2. Hapus `apps/game-hub/css/style.css` (tidak dimuat halaman mana pun) setelah dikonfirmasi.
3. Rapikan sisa transisi layout dan 2 animasi infinite yang dipertahankan.
4. Redesign lanjutan yang tertunda: sidebar SPT di tablet, ringkasan Accounting, SQL-PQ di layar kecil.

**Risiko:** regresi mode gelap. Mitigasi: tidak ada migrasi tanpa baseline visual.

### Tahap 15 — Pengalaman belajar · M–L (butuh keputusan Anda)
Landasan sudah ada: "Lanjutkan sesi", analitik topik lemah, panduan "Baru mulai?". Pilihan yang perlu diputuskan:
- **Jalur belajar terpandu** (urutan materi per tujuan, bukan hanya daftar modul). Butuh keputusan pedagogis dari Anda sebagai pengajar.
- **Latihan ulang topik lemah** (pengulangan berjarak dari data `LearningAnalytics`), tanpa angka karangan.
- **Penanda penguasaan per topik** yang jujur (berdasar jawaban nyata, dengan batas minimal data).
Jangan menambah gamifikasi (lencana/streak) sebelum jalur dan penguasaan jelas.

### Tahap 16 — Pengajar dan kelas nyata · M–L
1. Setelah uji nyata (Tahap 10): ekspor rekap per kelas/tugas, perbandingan antar-periode (impor dua gelombang rekap), dan cetak/PDF Ruang Pengajar.
2. Putuskan apakah rekap tetap berbasis berkas (privasi maksimal, nol server) atau opsional lewat Firebase (praktis, tapi menambah data pribadi). Rekomendasi: tetap berkas sampai ada kebutuhan nyata.
3. Lengkapi pesan galat berkas rekap (versi format, bidang hilang) dengan contoh perbaikannya.

## Gelombang 4 — Performa dan operasional

### Tahap 17 — Performa dan offline · M
1. **Selesai:** muat malas `exceljs.min.js` saat ekspor; service worker tetap menyimpan berkas agar ekspor pertama bisa dipakai offline.
2. **Diukur lokal:** Lighthouse mencatat skor di `docs/CI-DAN-KUALITAS.md`; performa masih di bawah 70% pada SPT, Accounting, Excel, dan SQL-PQ. Pengukuran CI dan uji jaringan lambat masih menunggu; jangan turunkan anggaran tanpa data produksi.
3. Uji alur pembaruan service worker di staging; pertimbangkan banner "versi baru tersedia".

### Tahap 18 — Operasional dan rantai pasokan · S–M
1. Dependabot untuk GitHub Actions dan `e2e/package.json`; daftar versi pustaka yang divendor beserta hash di `vendor/README`, dan guard yang gagal bila berkas vendor berubah tanpa dicatat.
2. `CHANGELOG` rilis dan tag versi; daftar periksa rilis tunggal (sambungkan ke `docs/CI-DAN-KUALITAS.md` bagian 4).
3. Jadikan Lighthouse *required check* setelah skor stabil beberapa minggu.
4. Pemantauan galat tanpa pelacak pihak ketiga (misalnya hanya `window.onerror` ke penampung lokal yang bisa diekspor pengguna), bila memang diperlukan.

## Urutan dan ketergantungan

```
10 Verifikasi nyata ─┬─> 12 Hapus unsafe-inline ──> 13 Privasi terlihat
                     ├─> 14 Redesign/warna (butuh baseline visual)
                     ├─> 16 Pengajar & kelas nyata
                     └─> 17 Performa/offline ──> 18 Operasional
11 Regulasi (paralel, berjalan terus; pekerjaan Anda sebagai ahli)
15 Pengalaman belajar (setelah keputusan pedagogis)
```

Urutan yang disarankan: **10 → 11 (mulai) → 12 → 13 → 14 → 17 → 16 → 15 → 18**.

## Keputusan yang perlu Anda ambil

1. Siapa meninjau regulasi (Tahap 11): Anda sendiri, atau rekan ahli pajak? Ini penentu waktu rilis materi.
2. Apakah rilis publik boleh jalan sebelum 25 regulasi teratas `teks-resmi`, dengan penanda "belum diverifikasi" di materi terkait?
3. Rekap pengajar: tetap berbasis berkas, atau opsional lewat Firebase?
4. Jalur belajar terpandu: urutan materi per tujuan, apa saja dan kapan dianggap "tuntas"?
5. Berapa lama Anda mau menunggu pembersihan `unsafe-inline` (Tahap 12) sebelum menganggap CSP "cukup"?

## Yang tetap di luar jangkauan pengujian otomatis

Kebenaran isi regulasi; keterbacaan materi bagi pemelajar; keamanan data di Firebase Console (rules yang tayang harus sama dengan `database.rules.json`); kepatuhan hukum privasi; dan pengalaman nyata pengguna. Semuanya butuh manusia, bukan CI.
