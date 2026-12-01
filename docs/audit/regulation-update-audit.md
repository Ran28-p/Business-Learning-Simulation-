# Audit sistem pembaruan regulasi (Fase 1–3)

Tanggal audit: 2026-11-30. Basis: commit `6bd818f` (`main`).

## Kondisi awal

- Workflow `materi-review.yml` ada, tetapi: cron tanggal 1 (`0 2 1 * *`), Issue hanya dibuat saat ada yang kedaluwarsa, satu Issue
  berlabel terus diperbarui, Issue ditutup otomatis saat lolos, job digagalkan untuk memicu notifikasi.
- Registry `scripts/regulasi-terpantau.json`: 61 entri; hanya 1 `teks-resmi`, 48 `sumber-sekunder`, 12 `pengetahuan-umum`.
  Field: `id, judul, status, verifikasi, terakhirDicek (YYYY-MM), topik, catatan, siklusCekBulan, url, digantiOleh, alias, dipantau`.
- Baseline pengujian hijau: `check-all` 37 pemeriksaan, `test-regulasi` 56, `test-pembahasan-angka` 50.

## Perubahan Fase 2

- Cron `17 2 2 * *`; `workflow_dispatch` dipertahankan.
- Issue `Pembaruan Regulasi Pajak — YYYY-MM` dibuat tiap bulan, tanpa duplikat (komentar pada run ulang), tanpa penutupan otomatis,
  assignee pemilik repo. Job gagal hanya untuk galat nyata.
- `check-staleness.mjs --markdown` selalu menulis laporan; `buatLaporanMarkdown` dan `judulIssueBulanan` di `scripts/lib/regulasi.mjs`.

## Perubahan Fase 3

- `scripts/regulasi-discover.mjs` + `scripts/lib/discovery/` (adapter modular), `scripts/regulasi-kandidat.json`, tes `tests/test-discovery.mjs`
  (terdaftar di `check-all` dan job `lint` pada `ci-deploy.yml`).

## Perubahan Fase 4

- `scripts/lib/rencana-ai.mjs` dan flag `--rencana-ai` pada `scripts/regulasi-review-pack.mjs` (keluaran lama `docs/TINJAUAN-REGULASI.md` tidak berubah).
- Workflow: langkah penyusunan paket, unggah artifact `rencana-kerja-ai`, ringkasan masuk Issue, pemotongan badan Issue > 60.000 karakter.
- Tes `tests/test-rencana-ai.mjs` ditulis; **belum dijalankan dan belum didaftarkan di `check-all`** (pengujian dijadwalkan di akhir).

## Perubahan Fase 5 (audit dan sinkronisasi SPT)

- Skema registry diperluas (field opsional, divalidasi di `validateRegistry`); `check-staleness` memeriksa integritas naskah. Dokumentasi: `Documentation/PEMELIHARAAN-MATERI.md`.
- 10 entri ditautkan ke naskah di `docs/sumber/` dengan sha256 yang dihitung dari berkas. Nomor tiap naskah dicocokkan dengan halaman pertamanya sendiri
  (`pdftotext`); lapisan teksnya hasil OCR dan berderau (mis. "2O2I" untuk 2021, "2923" untuk 2023).
- `SUMBER_RUJUKAN` diperluas ke 10 berkas `apps/spt` tambahan yang menyebut nomor regulasi (sebelumnya tidak diperiksa CI). Rujukan SPT yang tak terpetakan sebelumnya:
  `PMK 141/2015` (`faktur_bupot/script.js`, konteks Pasal 23 jasa lain) dan `PMK 101/2016` (Excel, konteks PTKP): didaftarkan sebagai `alias`
  dari `PMK 141/PMK.03/2015` dan `PMK 101/PMK.010/2016` setelah konteks pemakaiannya dicocokkan dengan judul entri.
- **Tidak ada isi materi, rumus, formulir, atau soal pajak yang diubah.** Tidak ditemukan regulasi baru yang terbukti berdampak: sumber resmi tidak terjangkau
  dari lingkungan pengembangan, sehingga tidak ada dasar hukum untuk mengubah angka.

### Temuan terbuka (butuh pembacaan naskah oleh manusia/AI yang dijalankan pengguna)

1. `docs/sumber/2024pmkeuangan074.pdf` = PMK 74/2024 (judul dari naskahnya: pembentukan cadangan piutang tak tertagih yang boleh dikurangkan dari
   penghasilan bruto) **belum punya entri registry**. Peringatan muncul di `check-staleness`. Status hukumnya tidak saya tetapkan.
2. 9 regulasi aktif sudah punya naskah lokal tetapi masih `sumber-sekunder`/`pengetahuan-umum`: tinggal dibaca dan dicocokkan (daftar di Paket Rencana Kerja AI, bagian C3).
3. `berlakuMulai`, `periodePajak`, `statusTinjauan` masih kosong untuk 61 entri (sengaja: tidak ditebak).
4. `apps/spt/js/calculators.js` tidak menyebut satu pun nomor regulasi; konstanta angka di `tax-engine.js` hanya 4 rujukan. Angka tertanam tanpa nomor tidak
   bisa ditelusuri otomatis; ditandai manual untuk entri kritis di paket AI.
5. Materi SPT: 27 dari 32 subbab bersumber, 5 dikecualikan (`noSourceNeeded`), 25 punya `reviewed` (dijaga ratchet `check-knowledge`).
6. Pengukuran per soal (`questions.json`) belum dilakukan; strukturnya belum dipetakan.

## Bukti pengujian (Fase 6, 2026-12-01)

| Pemeriksaan | Hasil |
|---|---|
| `node scripts/check-all.mjs` | 39 pemeriksaan lulus (sebelumnya 37; +`test-discovery`, +`test-rencana-ai`) |
| `node tests/test-regulasi.mjs` | 69 lolos (baseline 56) |
| `node tests/test-discovery.mjs` | 39 lolos |
| `node tests/test-rencana-ai.mjs` | 21 lolos |
| `node tests/test-pembahasan-angka.mjs` | 50 lolos (tidak berubah) |
| `node scripts/check-staleness.mjs`, `check-knowledge.mjs`, `regulasi-review-pack.mjs --stdout` | exit 0 |
| `npm test --prefix apps/spt` | exit 0 |
| `actionlint` 1.7.7 pada `materi-review.yml` dan `ci-deploy.yml` | tanpa temuan |
| Simulasi urutan workflow (skrip asli; `gh` tiruan, `jq` asli) | Issue dibuat dengan assignee; sumber mati tidak menggagalkan job; paket AI dan ringkasan terbentuk; badan Issue besar dipotong ke ~60 KB, UTF-8 valid |
| Service Worker / cache | Tidak ada berkas di `apps/` yang berubah, jadi tidak ada bump cache; `check-sw` lulus dalam `check-all` |

Cacat yang ditemukan dan diperbaiki saat tinjauan Fase 6: langkah unggah artifact memakai `hashFiles()` pada berkas di `RUNNER_TEMP` (di luar workspace),
sehingga akan selalu terlewati; kini memakai `steps.rencana.outcome`.

**Belum dijalankan:** Playwright (e2e), Lighthouse, dan run workflow nyata di GitHub (jadwal, notifikasi, pembacaan JDIH dari runner). Semuanya hanya bisa dibuktikan di CI/Actions milik repo.

## Keterbatasan yang diketahui

1. **Sumber belum teruji pada jaringan nyata.** Dari lingkungan pengembangan, domain JDIH/BPK tidak dapat diakses; parser JDIH Kemenkeu diuji
   dengan fixture berdasarkan struktur yang terlihat di beranda (tautan `/dok/<slug>`), bukan respons langsung runner. Run pertama di Actions
   adalah uji sungguhan; hasilnya (terbaca / terjangkau tanpa daftar / gagal) tercatat di Issue.
2. BPK memakai deteksi bot dan JDIHN tidak terjangkau saat dicoba; keduanya hanya uji jangkauan, tanpa pembacaan daftar.
3. Tidak ada adapter DJP.
4. Filter relevansi pajak berbasis kata kunci pada judul: bisa melewatkan dokumen dengan judul tak berkata kunci, dan bisa memasukkan yang tidak relevan.
5. Hash adalah hash identitas (nomor+judul), bukan hash isi PDF, kecuali jalur `--pdf` (sha256 berkas).
6. Workflow tidak menyimpan keadaan antarbulan (tanpa izin tulis); kandidat belum ditriase muncul berulang sampai berkas kandidat diperbarui lewat PR.
7. Registry belum memiliki field tanggal berlaku, periode pajak, hash dokumen, dan status tinjauan terpisah (Fase 5).
