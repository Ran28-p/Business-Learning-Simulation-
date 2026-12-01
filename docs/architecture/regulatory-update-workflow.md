# Alur pembaruan regulasi bulanan

Tujuan: setiap bulan pemilik repo menerima satu Issue yang berisi apa yang perlu ditinjau, tanpa server pribadi, tanpa layanan
berbayar, dan tanpa AI yang berjalan otomatis. AI hanya bekerja saat pengguna menjalankannya sendiri.

## Alur

```
cron 17 2 2 * *  (tanggal 2, 02:17 UTC = 09:17 WIB)  atau  workflow_dispatch
  └─ .github/workflows/materi-review.yml
       1. scripts/check-staleness.mjs --markdown    → umur verifikasi registry + subbab materi
       2. scripts/regulasi-discover.mjs --markdown  → pemeriksaan sumber resmi (kegagalan dilaporkan, bukan fatal)
       3. scripts/regulasi-review-pack.mjs --rencana-ai → Paket Rencana Kerja AI (ringkasan ke Issue, paket lengkap = artifact)
       4. gh issue: "Pembaruan Regulasi Pajak — YYYY-MM" (label tinjau-materi, assignee = pemilik repo)
       5. gagal HANYA bila langkah 1 menemukan galat nyata (mis. rujukan belum terdaftar)
```

## Aturan Issue

| Aturan | Cara |
|---|---|
| Satu Issue per bulan | judul persis `Pembaruan Regulasi Pajak — YYYY-MM` (bulan UTC) |
| Tanpa duplikat | pencarian judul persis di semua status; sudah ada → hasil ditambahkan sebagai **komentar** |
| Dibuat tiap bulan | juga bila tidak ada yang kedaluwarsa |
| Tidak ditutup otomatis | ditutup manual setelah pekerjaan selesai |
| Notifikasi | `--assignee <pemilik repo>`; bila pemilik adalah organisasi, Issue dibuat tanpa assignee |
| Tanpa secret tambahan | hanya `GITHUB_TOKEN` bawaan (`contents: read`, `issues: write`) |

## Sumber resmi (Fase 3)

Adapter ada di `scripts/lib/discovery/`, satu berkas per sumber. Status kemampuan jujur per sumber:

| Sumber | Kemampuan | Dasar |
|---|---|---|
| JDIH Kemenkeu | membaca daftar dokumen terbaru | beranda menampilkan tautan `/dok/<slug>` dan mengumumkan `feed.json`, `rss.xml`, `atom.xml`; tiap alamat dicoba terpisah |
| Database BPK | uji jangkauan saja | struktur halaman belum terverifikasi; situs memakai deteksi bot, bisa menolak runner |
| JDIH Nasional | uji jangkauan saja | struktur belum terverifikasi; bisa tidak terjangkau |
| DJP (pajak.go.id) | belum ada adapter | belum ada struktur yang terverifikasi; titik tambah: satu berkas adapter + daftar di `ADAPTERS` |

Antarmuka adapter: `{ id, nama, situs, kemampuan, periksa(opsi) → { status, percobaan[], items[], catatan } }`. Tiap `percobaan` mencatat
alamat, status HTTP, durasi, galat, dan waktu akses. Adapter baru hanya boleh membaca daftar bila parsernya sudah terbukti pada
halaman sungguhan, dan wajib diuji dengan fetch palsu di `tests/test-discovery.mjs`.

**Yang dilakukan dengan temuan:** dokumen dikelompokkan menjadi `terdaftar` (sudah di registry), `tidak-relevan` (bukan pajak,
berdasarkan kata kunci di judul), `ditriase`, atau `kandidat`. Duplikat dibuang berdasarkan identitas (mis. `PMK 77/2026`) atau, bila
nomor tidak terbaca, hash identitas (sha256 dari nomor+judul; **bukan** hash berkas). Judul yang menyebut "perubahan atas / pencabutan"
regulasi yang sudah terdaftar ditandai sebagai *dugaan* dan diprioritaskan; itu dugaan dari judul, bukan fakta hukum.

**Yang TIDAK dilakukan:** menetapkan status hukum, mengaktifkan regulasi baru, mengubah `regulasi-terpantau.json`, memanggil AI.

## Paket Rencana Kerja AI (Fase 4)

`node scripts/regulasi-review-pack.mjs --rencana-ai [--discovery d.json] [--out berkas] [--ringkas berkas]` menyusun instruksi untuk AI dari isi repo
aktual (`scripts/lib/rencana-ai.mjs`; fungsi murni, tanpa jaringan, tanpa AI). Bagian: **A** konteks proyek, **B** inventaris regulasi,
**C** tugas riset (regulasi terpilih, kandidat dokumen, hal belum terverifikasi), **D** analisis dampak (berkas yang menyebut tiap regulasi,
dikelompokkan: materi, rumus, formulir, validasi, soal & pembahasan, test, modul lain), **E** rencana eksekusi + berkas kandidat + perintah uji
(hanya yang ada di repo) + acceptance criteria, **F** templat laporan penyelesaian yang diisi AI. Setiap temuan berlabel `[DATA REPO]`,
`[KANDIDAT]`, atau `[BELUM TERVERIFIKASI]`, dan aturan AI (branch khusus, tidak menghapus historis, tidak mengarang) ada di kepala dokumen.

Di workflow, ringkasan (maks 12.000 karakter) masuk Issue dan paket penuh diunggah sebagai artifact `rencana-kerja-ai` (90 hari, gratis). Lokal, bawaan
keluaran `docs/RENCANA-KERJA-AI.md` (diabaikan git). Cara memakai: berikan berkas itu ke agen AI milikmu sendiri; Actions tidak pernah menjalankan AI.
Batas: dampak dihitung dari rujukan **tertulis** nomor regulasi; angka tertanam tanpa nomor tidak terdeteksi (paket menandai entri kritis untuk dicek manual).

## Berkas kandidat

`scripts/regulasi-kandidat.json` terpisah dari registry. Isinya hanya kandidat dan triasenya (`baru`, `ditinjau`, `ditolak` + `alasan`).
Workflow tidak menulis berkas ini (tidak ada izin `contents: write`, dan perubahan harus lewat PR). Kandidat yang belum ditriase
muncul lagi tiap bulan sampai ditangani. Mencatat kandidat secara lokal: `node scripts/regulasi-discover.mjs --simpan`.

## Fallback: unggah PDF manual

Bila sumber tidak terbaca: simpan PDF di `docs/sumber/`, lalu `node scripts/regulasi-discover.mjs --pdf docs/sumber/<berkas>.pdf --id "PMK 77/2026"`.
Skrip mencatat sha256 berkas dan menolak duplikat. Ekstraksi teks PDF tidak dilakukan otomatis (tanpa dependensi); isi dibaca manusia atau AI
yang dijalankan pengguna.

## Memeriksa dan memulihkan jadwal

- Penjadwal GitHub boleh terlambat beberapa menit (kadang lebih saat beban tinggi) dan hanya membaca workflow di **default branch**.
- Repo publik: jadwal dinonaktifkan GitHub setelah 60 hari tanpa aktivitas repo. Cek tab **Actions → Pembaruan Regulasi Bulanan**; bila ada
  banner "disabled", klik **Enable workflow**. Commit apa pun (atau menjalankan manual) mengaktifkan kembali.
- Jalankan manual: Actions → Pembaruan Regulasi Bulanan → **Run workflow**. Di bulan yang sama hasilnya jadi komentar pada Issue yang ada.
- Issue bulan ini tidak muncul: periksa (1) tab Actions ada run bulan ini, (2) log langkah "Buat atau perbarui Issue bulanan", (3) pengaturan
  Issues repo aktif, (4) Settings → Actions → izin workflow tidak dibatasi menjadi read-only untuk `issues`.
- Notifikasi tidak diterima: pastikan akun pemilik **Watching** repo (atau Participating) dan notifikasi Issues tidak dimatikan di pengaturan GitHub.

## Menguji lokal

```
node tests/test-regulasi.mjs && node tests/test-discovery.mjs
node scripts/regulasi-discover.mjs --offline --markdown /tmp/k.md   # tanpa jaringan
node scripts/check-all.mjs
```
