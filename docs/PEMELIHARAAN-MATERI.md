# Pemeliharaan Materi

Panduan menjaga materi Portal Belajar tetap akurat dan tepercaya setelah Fase 0–4.
Materi pajak paling cepat usang, jadi proses ini sengaja dibuat ringan dan otomatis.

## Alat yang sudah ada

| Alat | Fungsi | Dijalankan |
|---|---|---|
| `scripts/check-knowledge.mjs` | Skema materi, ratchet cakupan sumber, kelengkapan pembahasan soal | CI tiap push |
| `scripts/check-staleness.mjs` | Daftar regulasi valid, setiap regulasi yang dirujuk **terdaftar**, laporan umur verifikasi | CI tiap push (tanpa gagal karena umur) dan bulanan (gagal bila kedaluwarsa) |
| `tests/test-pembahasan-angka.mjs` | Contoh hitung di materi dicocokkan dengan mesin pajak | CI tiap push |
| `.github/workflows/materi-review.yml` | Pengingat terjadwal tanggal 1 tiap bulan | GitHub Actions |

## Daftar regulasi (`scripts/regulasi-terpantau.json`)

Setiap peraturan yang disebut di materi, soal, atau pembahasan harus ada di sini. Isi tiap entri:

- `id` — contoh `PMK 131/2024` (alias bentuk lain di `alias`)
- `status` — `berlaku`, `diubah`, `historis` (sudah diganti; wajib `digantiOleh`), atau `dicabut`
- `verifikasi` — `teks-resmi`, `sumber-sekunder`, atau `pengetahuan-umum`
- `terakhirDicek` — `YYYY-MM`
- `topik` — modul yang memakainya; `catatan` — hal yang perlu dicek manual

Menambah regulasi baru di materi tanpa mendaftarkannya akan **menggagalkan CI**.

## Apa arti "umur verifikasi"?

`terakhirDicek` adalah kapan **manusia** terakhir membuka teks resmi sebuah regulasi dan mencocokkannya dengan materi.
Batas umur BUKAN klaim bahwa hukum berubah tiap N bulan; ia alarm: "sudah terlalu lama tak ada yang memeriksa".
Satu angka untuk semua regulasi tidak cocok (UU jarang berubah, PMK/PP turunan bisa berubah beberapa kali sebulan),
jadi siklusnya per jenis (`scripts/lib/regulasi.mjs`):

| Jenis | Siklus | Catatan |
|---|---|---|
| `UU`, `PSAK` | 12 bulan | jarang berubah |
| `PMK`, `PP`, `SE-`, `PER-`, dll. | 3 bulan | bawaan peraturan turunan |
| Entri dengan `siklusCekBulan: 1` | 1 bulan | angka/tarif dipakai langsung mesin hitung atau soal: PMK 131/2024, PMK 168/2023, PMK 81/2024, PMK 1/2026, PMK 111/2025, PP 20/2026, PP 58/2023 |

Entri kedaluwarsa bila umurnya **lebih dari** siklus. Pemeriksaan jalan tiap tanggal 1, jadi siklus 1 berarti jeda
maksimal sekitar 2 bulan. `--max-age-months` (bawaan 6) kini hanya berlaku untuk tanggal `reviewed` per subbab materi.
Entri berstatus `historis`/`dicabut` tidak dihitung kedaluwarsa. Bila materi masih merujuk regulasi `dicabut`, skrip memberi peringatan.

**Batas alat ini:** skrip hanya mengukur kapan terakhir dicek, bukan apakah hukumnya berubah. Perubahan baru tetap
harus ditemukan manusia (pajak.go.id/peraturan, jdih.kemenkeu.go.id, peraturan.bpk.go.id). Tambahkan `siklusCekBulan`
pada entri yang kamu tahu sering berubah. Contoh nyata: PMK 242/2014 baru ketahuan dicabut PMK 81/2024 saat diperiksa.

## Issue otomatis tiap bulan

`.github/workflows/materi-review.yml` (tanggal 1, 02:00 UTC) menjalankan `check-staleness.mjs --fail-on-stale --markdown`.
Bila ada yang jatuh tempo, workflow membuka SATU Issue berlabel `tinjau-materi` (bulan berikutnya Issue yang sama diperbarui,
bukan dibuat ganda) berisi daftar centang per regulasi + tautan: naskah di daftar, halaman "diubah/dicabut oleh" JDIH Kemenkeu
(PMK), dan database BPK. Job tetap gagal agar ada notifikasi email. Bila pemeriksaan lolos, Issue itu ditutup otomatis.
Pola tautan JDIH mengikuti tautan yang sudah ada; bila 404, cari nomor peraturannya manual. Bisa dijalankan manual dari tab Actions.

## Alur tinjau berkala (tiap bulan untuk entri kritis; selebihnya menurut siklus di atas, dan saat ada PMK/PP baru)

1. Jalankan `node scripts/check-staleness.mjs`. Lihat bagian "Umur verifikasi" dan "prioritas".
2. Untuk tiap regulasi kedaluwarsa atau berprioritas: buka teks resmi (peraturan.go.id, jdih.kemenkeu.go.id, pajak.go.id).
3. Bila ada perubahan: perbaiki materi/soal/pembahasan, perbarui entri (`status`, `digantiOleh`, `catatan`).
4. Naikkan `verifikasi` menjadi `teks-resmi` bila sudah dibaca dari teks aslinya, lalu isi `terakhirDicek`.
5. Perbarui `reviewed` pada subbab materi yang terdampak, dan `sources` bila perlu.
6. Jalankan `node tests/test-pembahasan-angka.mjs` bila ada tarif, PTKP, atau angka contoh yang berubah; sesuaikan mesin `apps/spt/js/shared/tax-engine.js` lebih dulu, baru materinya.
7. Jalankan `node scripts/check-knowledge.mjs --update-baseline` bila cakupan sumber bertambah.
8. Naikkan `CACHE_NAME` di `sw.js` aplikasi yang terdampak, dan catat di `CHANGELOG-MATERI.md`.

## Prioritas verifikasi ke teks resmi saat ini

Naskah resmi disimpan di `docs/sumber/`. Sudah diverifikasi dari teks resmi: **PMK 131/2024** (`docs/sumber/pmk131-2024.pdf`, dicek 2026-11). Selebihnya masih lewat sumber sekunder atau pengetahuan umum. Urutan yang disarankan:

1. **PP 20/2026**: batas waktu OP dan PT Perorangan, serta Pasal II peralihan.
2. ~~PMK 131/2024~~ — selesai (teks resmi).
3. **PMK 111/2025**: tenggat tanggapan SP2DK.
4. **PMK 168/2023** dan **PMK 81/2024**: TER, biaya jabatan, Coretax.
5. Sisanya yang bertanda `pengetahuan-umum` di daftar.

## Hal yang berubah tiap bulan (jangan di-hardcode)

- Tarif bunga sanksi administrasi (KMK bulanan) — contoh di materi hanya ilustrasi bertanggal.
- Kurs, suku bunga acuan, dan insentif sementara.

## Aturan menulis materi baru

- Setiap subbab memuat `sources` (tipe, rujukan, catatan, tautan https) dan `reviewed` hanya bila klaim benar-benar diverifikasi; atau `noSourceNeeded` dengan alasan.
- Contoh hitung ditulis dengan angka yang bisa dihitung ulang oleh mesin, lalu ditambahkan ke `tests/test-pembahasan-angka.mjs`.
- Soal baru wajib punya `pembahasan` lengkap (lihat lint di `check-knowledge.mjs`).
