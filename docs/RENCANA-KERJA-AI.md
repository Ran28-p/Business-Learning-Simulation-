# Paket Rencana Kerja AI — pembaruan regulasi 2026-12

_Disusun otomatis oleh `node scripts/regulasi-review-pack.mjs --rencana-ai` pada 2026-12-01 dari isi repository. Jangan disunting tangan; jalankan ulang._

> **ATURAN UNTUK AI YANG MENJALANKAN PAKET INI**
> 1. Pembaruan dikerjakan di branch khusus (`regulasi/2026-12`), bukan langsung di `main`. Semua perubahan lewat CI dan persetujuan pemilik repo sebelum merge.
> 2. Jangan menyatakan status hukum tanpa bukti naskah resmi. Jangan mengisi `verifikasi: "teks-resmi"` kecuali naskah aslinya sudah dibaca.
> 3. Jangan menghapus regulasi historis (dibutuhkan simulasi tahun pajak lama). Jangan mengaktifkan regulasi baru yang belum diverifikasi.
> 4. Jangan mengabaikan tes yang gagal. Jangan memakai layanan berbayar atau mengirim data ke layanan eksternal berbayar.
> 5. Jangan mengarang hasil penelitian. Beri label tiap temuan: **[DATA REPO]**, **[KANDIDAT]** (pembacaan otomatis, belum diverifikasi), atau **[BELUM TERVERIFIKASI]**. Bila tidak menemukan naskah, tulis "tidak ditemukan".

## A. PROJECT CONTEXT  `[DATA REPO]`

- Aplikasi (`apps/`): accounting, excel, game-hub, pengajar, spt, sql-pq. Fokus pembaruan: `apps/spt`. Situs statis HTML/CSS/JS di GitHub Pages; Firebase untuk fungsi tertentu (`firebase.json` ✓).
- Service Worker SPT: cache `sim-spt-shell-v38-gamelan`; bila berkas di `apps/spt` berubah, naikkan versi cache dan jalankan `node scripts/check-sw.mjs` (✓).
- Skrip `apps/spt/package.json`: test, test:tax-engine, test:npwp-utils, test:backup-utils, test:formulir-utils, test:progress-merge.
- Workflow: ci-deploy.yml, lighthouse.yml, materi-review.yml, visual-baseline.yml.
- Berkas pemeliharaan regulasi: registry `scripts/regulasi-terpantau.json` ✓ · kandidat `scripts/regulasi-kandidat.json` ✓ · `scripts/check-staleness.mjs` ✓ · `scripts/lib/regulasi.mjs` ✓ · `Documentation/PEMELIHARAAN-MATERI.md` ✓ · `Documentation/ARCHITECTURE.md` ✓ · `docs/TINJAUAN-REGULASI.md` ✓ · naskah resmi di `docs/sumber/` ✓.
- Teknologi: Node.js tanpa dependensi untuk skrip pemeliharaan; tes `.mjs` mandiri. Biaya wajib Rp0 (lihat `docs/architecture/zero-cost-policy.md`).

## B. REGULATION INVENTORY  `[DATA REPO]` — 61 entri

Status hukum, verifikasi, dan tanggal cek di bawah adalah isi registry apa adanya; **belum tentu mutakhir**. Hash naskah hanya membuktikan keutuhan berkas, bukan bahwa isinya sudah diverifikasi.
Kelengkapan field opsional: berlakuMulai 0/61 · periodePajak 0/61 · statusTinjauan 0/61 · naskah lokal (berkas+hashDokumen) 10/61. Yang kosong = belum diisi dari naskah, bukan "tidak ada".

| Nomor | Judul | Status hukum | Verifikasi | Dicek | Siklus | Sumber resmi | Naskah di repo (sha256) | Dipakai di |
|---|---|---|---|---|---:|---|---|---|
| UU 7/1983 | Pajak Penghasilan (PPh), sebagaimana diubah terakhir dengan UU 7/2021 | diubah | sumber-sekunder | 2026-10 | 12 bln | [database peraturan BPK (car…](https://peraturan.bpk.go.id/) | — | knowledge-accounting.js, knowledge-spt.js, index.html, questions.json (+1) |
| UU 6/1983 | Ketentuan Umum dan Tata Cara Perpajakan (KUP), diubah UU 7/2021 | diubah | sumber-sekunder | 2026-10 | 12 bln | [database peraturan BPK (car…](https://peraturan.bpk.go.id/) | — | knowledge-spt.js, questions-pembahasan.js |
| UU 8/1983 | Pajak Pertambahan Nilai dan PPnBM, diubah UU 7/2021 | diubah | sumber-sekunder | 2026-10 | 12 bln | [database peraturan BPK (car…](https://peraturan.bpk.go.id/) | — | knowledge-spt.js, index.html, questions.json, questions-pembahasan.js |
| UU 7/2021 | Harmonisasi Peraturan Perpajakan (HPP) | berlaku | sumber-sekunder | 2026-11 | 12 bln | [database peraturan BPK (car…](https://peraturan.bpk.go.id/) | `7TAHUN2021UU.pdf` 4e4be3e2 | knowledge-accounting.js, knowledge-excel.js, knowledge-spt.js, index.html (+2) |
| UU 1/2022 | Hubungan Keuangan antara Pusat dan Daerah (HKPD) | berlaku | sumber-sekunder | 2026-10 | 12 bln | [database peraturan BPK (car…](https://peraturan.bpk.go.id/) | — | index.html, questions.json |
| UU 10/2020 | Bea Meterai | berlaku | sumber-sekunder | 2026-10 | 12 bln | [database peraturan BPK (car…](https://peraturan.bpk.go.id/) | — | index.html, questions.json |
| UU 12/1985 | Pajak Bumi dan Bangunan | diubah | sumber-sekunder | 2026-10 | 12 bln | [database peraturan BPK (car…](https://peraturan.bpk.go.id/) | — | index.html, questions.json |
| UU 12/1994 | Perubahan UU PBB | berlaku | sumber-sekunder | 2026-10 | 12 bln | [database peraturan BPK (car…](https://peraturan.bpk.go.id/) | — | index.html, questions.json |
| UU 10/1995 | Kepabeanan (UU Kepabeanan), diubah UU 17/2006 | diubah | pengetahuan-umum | 2026-10 | 12 bln | [database peraturan BPK (car…](https://peraturan.bpk.go.id/) | — | index.html, questions.json |
| UU 17/2006 | Perubahan UU Kepabeanan | berlaku | pengetahuan-umum | 2026-10 | 12 bln | [database peraturan BPK (car…](https://peraturan.bpk.go.id/) | — | index.html, questions.json |
| UU 11/1995 | Cukai (UU Cukai), diubah UU 39/2007 | diubah | pengetahuan-umum | 2026-10 | 12 bln | [database peraturan BPK (car…](https://peraturan.bpk.go.id/) | — | index.html, questions.json |
| UU 39/2007 | Perubahan UU Cukai | berlaku | pengetahuan-umum | 2026-10 | 12 bln | [database peraturan BPK (car…](https://peraturan.bpk.go.id/) | — | index.html, questions.json |
| PP 20/2026 | Perubahan atas PP 55/2022 (PPh final UMKM) | berlaku | sumber-sekunder | 2026-11 | 1 bln | [naskah/sumber di daftar](https://peraturan.bpk.go.id/Details/349415/pp-no-20-tahun-2026) | `2026pp020.pdf` 3aadd857 | knowledge-spt.js, index.html, app-main.js, form-pembahasan.js (+5) |
| PP 55/2022 | Penyesuaian Pengaturan di Bidang PPh | diubah | sumber-sekunder | 2026-10 | 3 bln | [database peraturan BPK (car…](https://peraturan.bpk.go.id/) | — | knowledge-spt.js, index.html, app-form1771.js, app-main.js (+6) |
| PP 23/2018 | PPh atas penghasilan dari usaha UMKM (0,5%) | historis | sumber-sekunder | 2026-10 | 3 bln | [database peraturan BPK (car…](https://peraturan.bpk.go.id/) | — | dataset-generator.js, knowledge-spt.js, app-main.js, index.html (+1) |
| PP 46/2013 | PPh atas usaha dengan peredaran tertentu (1%) | historis | pengetahuan-umum | 2026-10 | 3 bln | [database peraturan BPK (car…](https://peraturan.bpk.go.id/) | — | index.html, questions.json |
| PP 34/2017 | PPh final atas pengalihan dan sewa tanah/bangunan (10%) | berlaku | sumber-sekunder | 2026-11 | 3 bln | [database peraturan BPK (car…](https://peraturan.bpk.go.id/) | `34TAHUN2017PP.pdf` 2f5af8d0 | knowledge-spt.js, script.js, form-pembahasan.js, kasus-spt.js (+3) |
| PP 58/2023 | Tarif PPh Pasal 21 (TER) | berlaku | sumber-sekunder | 2026-11 | 1 bln | [database peraturan BPK (car…](https://peraturan.bpk.go.id/) | `2023pp058.pdf` 69b2e76e | knowledge-excel.js, payroll-ter.js, knowledge-spt.js, index.html (+8) |
| PP 60/2010 | Zakat/sumbangan keagamaan wajib sebagai pengurang penghasilan bruto | berlaku | pengetahuan-umum | 2026-10 | 3 bln | [database peraturan BPK (car…](https://peraturan.bpk.go.id/) | — | form-pembahasan.js |
| PP 131/2000 | PPh atas bunga deposito dan tabungan (20%) | diubah | sumber-sekunder | 2026-10 | 3 bln | [database peraturan BPK (car…](https://peraturan.bpk.go.id/) | — | index.html, questions.json |
| PP 132/2000 | PPh atas hadiah undian (25%) | berlaku | pengetahuan-umum | 2026-10 | 3 bln | [database peraturan BPK (car…](https://peraturan.bpk.go.id/) | — | index.html, questions.json |
| PP 19/2009 | PPh atas dividen WP OP dalam negeri (10% final) | historis | sumber-sekunder | 2026-10 | 3 bln | [database peraturan BPK (car…](https://peraturan.bpk.go.id/) | — | — |
| PP 9/2022 | PPh final jasa konstruksi (perubahan kedua PP 51/2008) | berlaku | pengetahuan-umum | 2026-10 | 3 bln | [database peraturan BPK (car…](https://peraturan.bpk.go.id/) | — | script.js, index.html, questions.json |
| PMK 131/2024 | Perhitungan PPN dengan DPP nilai lain (11/12) | berlaku | teks-resmi | 2026-11 | 1 bln | [naskah/sumber di daftar](https://jdih.kemenkeu.go.id/api/download/ad276b82-94bd-4197-b409-af33e2842cd6/2024pmkeuangan131.pdf) | `pmk131-2024.pdf` bd2b4590 | taxCaseStudies.js, taxConstants.js, taxState.js, knowledge-spt.js (+6) |
| PMK 168/2023 | Pelaksanaan PP 58/2023 (PPh 21 TER, biaya jabatan) | berlaku | sumber-sekunder | 2026-11 | 1 bln | [JDIH Kemenkeu: diubah/dicab…](https://jdih.kemenkeu.go.id/dok/pmk-168-tahun-2023/evaluasi) | `2023pmkeuangan168.pdf` 6b06a241 | knowledge-excel.js, payroll-ter.js, dataset-generator.js, karyawan.js (+10) |
| PMK 111/2025 | Pengawasan Kepatuhan Wajib Pajak (SP2DK), efektif 1 Januari 2026 | berlaku | sumber-sekunder | 2026-11 | 1 bln | [JDIH Kemenkeu: diubah/dicab…](https://jdih.kemenkeu.go.id/dok/pmk-111-tahun-2025/evaluasi) | `2025pmkeuangan111.pdf` 83364084 | knowledge-spt.js, questions-pembahasan.js |
| PMK 81/2024 | Ketentuan perpajakan Coretax (pengganti banyak PMK pelaksana KUP/PPN) | berlaku | sumber-sekunder | 2026-11 | 1 bln | [JDIH Kemenkeu: diubah/dicab…](https://jdih.kemenkeu.go.id/dok/pmk-81-tahun-2024/evaluasi) | `2024pmkeuangan081.pdf` b8f385de | knowledge-spt.js, index.html, script.js, index.html (+3) |
| PMK 1/2026 | Perubahan Keempat atas PMK 81/2024 tentang ketentuan perpajakan Coret… | berlaku | sumber-sekunder | 2026-11 | 1 bln | [naskah/sumber di daftar](https://peraturan.bpk.go.id/Details/342160/pmk-no-1-tahun-2026) | `2026pmkeuangan001.pdf` d2a1ffe9 | knowledge-spt.js, index.html, script.js, questions-pembahasan.js (+1) |
| PMK 18/PMK.03/2021 | Pelaksanaan UU Cipta Kerja bidang PPh, PPN, KUP | diubah | sumber-sekunder | 2026-10 | 3 bln | [JDIH Kemenkeu: diubah/dicab…](https://jdih.kemenkeu.go.id/dok/18-pmk-03-2021/evaluasi) | — | knowledge-spt.js |
| PMK 101/PMK.010/2016 | Penyesuaian PTKP (TK/0 Rp54 juta) | berlaku | sumber-sekunder | 2026-11 | 3 bln | [JDIH Kemenkeu: diubah/dicab…](https://jdih.kemenkeu.go.id/dok/101-pmk-010-2016/evaluasi) | — | knowledge-excel.js, payroll-ter.js, penggajian.js, knowledge-spt.js (+1) |
| PMK 141/PMK.03/2015 | Jenis jasa lain objek PPh Pasal 23 | berlaku | sumber-sekunder | 2026-10 | 3 bln | [JDIH Kemenkeu: diubah/dicab…](https://jdih.kemenkeu.go.id/dok/141-pmk-03-2015/evaluasi) | — | knowledge-spt.js, script.js, index.html, questions.json (+1) |
| PMK 250/PMK.03/2008 | Biaya jabatan dan biaya pensiun | berlaku | sumber-sekunder | 2026-10 | 3 bln | [naskah/sumber di daftar](https://jdih.kemenkeu.go.id/api/download/fulltext/2008/250~PMK.03~2008Per.htm) | — | knowledge-spt.js, form-pembahasan.js |
| PMK 96/PMK.03/2009 | Pengelompokan harta berwujud bukan bangunan untuk penyusutan | berlaku | sumber-sekunder | 2026-10 | 3 bln | [JDIH Kemenkeu: diubah/dicab…](https://jdih.kemenkeu.go.id/dok/96-pmk-03-2009/evaluasi) | — | knowledge-spt.js |
| PMK 72/2023 | Pembaruan pengelompokan harta penyusutan fiskal | berlaku | pengetahuan-umum | 2026-10 | 3 bln | [JDIH Kemenkeu: diubah/dicab…](https://jdih.kemenkeu.go.id/dok/pmk-72-tahun-2023/evaluasi) | `2023pmkeuangan072.pdf` c9e1a980 | knowledge-spt.js |
| PMK 242/PMK.03/2014 | Tata cara pembayaran dan penyetoran pajak (setor tgl 10, lapor tgl 20) | dicabut | sumber-sekunder | 2026-11 | 3 bln | [JDIH Kemenkeu: diubah/dicab…](https://jdih.kemenkeu.go.id/dok/242-pmk-03-2014/evaluasi) | — | — |
| PMK 02/PMK.03/2010 | Biaya entertainment, representasi, jamuan tamu (daftar nominatif) | berlaku | pengetahuan-umum | 2026-10 | 3 bln | [JDIH Kemenkeu: diubah/dicab…](https://jdih.kemenkeu.go.id/dok/02-pmk-03-2010/evaluasi) | — | questions-pembahasan.js |
| PMK 105/PMK.03/2009 | Piutang tak tertagih yang dapat dikurangkan | berlaku | pengetahuan-umum | 2026-10 | 3 bln | [JDIH Kemenkeu: diubah/dicab…](https://jdih.kemenkeu.go.id/dok/105-pmk-03-2009/evaluasi) | — | knowledge-accounting.js |
| SE-02/PJ/2024 | Petunjuk teknis pemotongan PPh 21 metode TER | berlaku | sumber-sekunder | 2026-10 | 3 bln | [database peraturan BPK (car…](https://peraturan.bpk.go.id/) | — | knowledge-spt.js |
| SE-05/PJ/2022 | Landasan SP2DK sebelum PMK 111/2025 | historis | sumber-sekunder | 2026-10 | 3 bln | [database peraturan BPK (car…](https://peraturan.bpk.go.id/) | — | knowledge-spt.js |
| PSAK 201 | Penyajian Laporan Keuangan (dahulu PSAK 1) | berlaku | sumber-sekunder | 2026-10 | 12 bln | [naskah/sumber di daftar](https://web.iaiglobal.or.id/assets/files/file_publikasi/Komparasi%20Perubahan%20Penomoran%20PSAK%20ISAK%20SAK%20Indonesia_FINAL.pdf) | — | knowledge-accounting.js, validationEngine.js, aiTutor.js |
| PSAK 207 | Laporan Arus Kas (dahulu PSAK 2) | berlaku | sumber-sekunder | 2026-10 | 12 bln | [naskah/sumber di daftar](https://web.iaiglobal.or.id/assets/files/file_publikasi/Komparasi%20Perubahan%20Penomoran%20PSAK%20ISAK%20SAK%20Indonesia_FINAL.pdf) | — | knowledge-accounting.js |
| PSAK 212 | Pajak Penghasilan (dahulu PSAK 46) | berlaku | sumber-sekunder | 2026-10 | 12 bln | [naskah/sumber di daftar](https://web.iaiglobal.or.id/assets/files/file_publikasi/Komparasi%20Perubahan%20Penomoran%20PSAK%20ISAK%20SAK%20Indonesia_FINAL.pdf) | — | knowledge-accounting.js, knowledge-spt.js, questions-pembahasan.js |
| PSAK 216 | Aset Tetap (dahulu PSAK 16) | berlaku | sumber-sekunder | 2026-10 | 12 bln | [naskah/sumber di daftar](https://web.iaiglobal.or.id/assets/files/file_publikasi/Komparasi%20Perubahan%20Penomoran%20PSAK%20ISAK%20SAK%20Indonesia_FINAL.pdf) | — | knowledge-accounting.js, aiTutor.js, knowledge-spt.js |
| PSAK 115 | Pendapatan dari Kontrak dengan Pelanggan (dahulu PSAK 72) | berlaku | sumber-sekunder | 2026-10 | 12 bln | [naskah/sumber di daftar](https://web.iaiglobal.or.id/assets/files/file_publikasi/Komparasi%20Perubahan%20Penomoran%20PSAK%20ISAK%20SAK%20Indonesia_FINAL.pdf) | — | knowledge-accounting.js, aiTutor.js |
| PSAK 109 | Instrumen Keuangan (dahulu PSAK 71) | berlaku | sumber-sekunder | 2026-10 | 12 bln | [naskah/sumber di daftar](https://web.iaiglobal.or.id/assets/files/file_publikasi/Komparasi%20Perubahan%20Penomoran%20PSAK%20ISAK%20SAK%20Indonesia_FINAL.pdf) | — | knowledge-accounting.js |
| PSAK 1 | Penyajian Laporan Keuangan — penomoran lama | historis | sumber-sekunder | 2026-10 | 12 bln | — | — | knowledge-accounting.js, validationEngine.js, aiTutor.js |
| PSAK 2 | Laporan Arus Kas — penomoran lama | historis | sumber-sekunder | 2026-10 | 12 bln | — | — | knowledge-accounting.js |
| PSAK 46 | Pajak Penghasilan — penomoran lama | historis | sumber-sekunder | 2026-10 | 12 bln | — | — | knowledge-accounting.js, knowledge-spt.js |
| PSAK 16 | Aset Tetap — penomoran lama | historis | sumber-sekunder | 2026-10 | 12 bln | — | — | knowledge-accounting.js, aiTutor.js |
| PSAK 72 | Pendapatan dari Kontrak dengan Pelanggan — penomoran lama | historis | sumber-sekunder | 2026-10 | 12 bln | — | — | knowledge-accounting.js, aiTutor.js |
| PSAK 71 | Instrumen Keuangan — penomoran lama | historis | sumber-sekunder | 2026-10 | 12 bln | — | — | knowledge-accounting.js |
| SE-22/PJ.24/1990 | Pembulatan jumlah pajak ke bawah dalam rupiah penuh (PPh 21) | berlaku | sumber-sekunder | 2026-10 | 3 bln | [database peraturan BPK (car…](https://peraturan.bpk.go.id/) | — | knowledge-excel.js, penggajian.js |
| PMK 51/2025 | Pemungutan PPh Pasal 22 atas penyerahan barang dan kegiatan di bidang… | berlaku | sumber-sekunder | 2026-11 | 3 bln | [naskah/sumber di daftar](https://jdih.kemenkeu.go.id/dok/pmk-51-tahun-2025/overview) | — | script.js |
| PMK 34/PMK.010/2017 | Pemungutan PPh Pasal 22 (versi lama) | historis | sumber-sekunder | 2026-11 | 3 bln | [JDIH Kemenkeu: diubah/dicab…](https://jdih.kemenkeu.go.id/dok/34-pmk-010-2017/evaluasi) | — | script.js |
| PMK 41/PMK.010/2022 | Perubahan PMK 34/PMK.010/2017 (tarif impor barang tertentu) | historis | sumber-sekunder | 2026-11 | 3 bln | [JDIH Kemenkeu: diubah/dicab…](https://jdih.kemenkeu.go.id/dok/41-pmk-010-2022/evaluasi) | — | script.js |
| PMK 37/2025 | Penunjukan marketplace (PMSE) sebagai pemungut PPh Pasal 22 0,5% | berlaku | sumber-sekunder | 2026-11 | 3 bln | [JDIH Kemenkeu: diubah/dicab…](https://jdih.kemenkeu.go.id/dok/pmk-37-tahun-2025/evaluasi) | — | — |
| PMK 11/2025 | Ketentuan nilai lain sebagai DPP dan besaran tertentu PPN (omnibus pe… | berlaku | sumber-sekunder | 2026-11 | 3 bln | [JDIH Kemenkeu: diubah/dicab…](https://jdih.kemenkeu.go.id/dok/pmk-11-tahun-2025/evaluasi) | — | — |
| PP 34/2016 | PPh atas penghasilan dari pengalihan hak atas tanah/bangunan dan PPJB… | berlaku | sumber-sekunder | 2026-11 | 3 bln | [database peraturan BPK (car…](https://peraturan.bpk.go.id/) | — | script.js |
| PMK 92/PMK.03/2019 | PPh Pasal 22 atas penjualan barang sangat mewah (5%) | berlaku | pengetahuan-umum | 2026-11 | 3 bln | [JDIH Kemenkeu: diubah/dicab…](https://jdih.kemenkeu.go.id/dok/92-pmk-03-2019/evaluasi) | — | script.js |
| PMK 112/2022 | NPWP bagi WP OP, badan, dan instansi pemerintah (NIK sebagai NPWP), d… | diubah | sumber-sekunder | 2026-11 | 3 bln | [JDIH Kemenkeu: diubah/dicab…](https://jdih.kemenkeu.go.id/dok/pmk-112-tahun-2022/evaluasi) | — | npwp-utils.js |
| PSAK 118 | Penyajian dan Pengungkapan dalam Laporan Keuangan (adopsi IFRS 18), p… | berlaku | sumber-sekunder | 2026-11 | 12 bln | — | — | knowledge-accounting.js |

**Rujukan di kode yang TIDAK ada di registry** `[DATA REPO]` (10): PMK 77/2026 (test-discovery.mjs, test-rencana-ai.mjs); PMK 118/2024 (test-discovery.mjs); PMK 2/2026 (test-discovery.mjs); PMK 80/2026 (test-discovery.mjs); PMK 54/2026 (test-discovery.mjs); PMK 71/2026 (test-discovery.mjs); PMK 99/2026 (test-discovery.mjs); PMK 242/2014 (test-regulasi.mjs); PP 1/2020 (test-regulasi.mjs); PP 9/9999 (test-regulasi.mjs)

## C. RESEARCH TASK

### C1. Regulasi yang harus diperiksa  `[DATA REPO]`

Terpilih 13 regulasi (urut prioritas). Tiap butir: baca naskah resmi, cocokkan, catat hasilnya sebagai bukti. Naskah di `docs/sumber/` memiliki lapisan teks hasil OCR yang bisa berderau (mis. angka 2021 terbaca "2O2I"): cocokkan angka dan pasal dengan teliti, bila ragu lihat halaman PDF-nya.

- [ ] **PMK 168/2023** — Pelaksanaan PP 58/2023 (PPh 21 TER, biaya jabatan)
  - alasan masuk daftar: entri kritis (siklusCekBulan); verifikasi lemah (sumber-sekunder) dan banyak dipakai
  - status registry: berlaku · verifikasi **sumber-sekunder** · dicek 2026-11
  - tautan resmi: [JDIH Kemenkeu: diubah/dicabut oleh](https://jdih.kemenkeu.go.id/dok/pmk-168-tahun-2023/evaluasi) · [database peraturan BPK (cari nomornya)](https://peraturan.bpk.go.id/)
  - naskah sudah ada di repo: `docs/sumber/2023pmkeuangan168.pdf` (sha256 6b06a241f9cd…); baca: `pdftotext -layout docs/sumber/2023pmkeuangan168.pdf -`
  - bagian yang perlu dicocokkan (catatan registry): Tabel TER A/B/C (44/40/41 lapisan), tarif Pasal 17, biaya jabatan, dan contoh hitung dicocokkan baris demi baris dengan slide resmi DJP "PMK 168 Tahun 2023 tentang PPh Pasal 21 TER" (pajak.go.id) pada 12 Okt 2026 — bukan dengan naskah PMK; tests/test-payroll-ter.mjs menjaga kecocokan. Latihan Pengg…
- [ ] **PP 58/2023** — Tarif PPh Pasal 21 (TER)
  - alasan masuk daftar: entri kritis (siklusCekBulan); verifikasi lemah (sumber-sekunder) dan banyak dipakai
  - status registry: berlaku · verifikasi **sumber-sekunder** · dicek 2026-11
  - tautan resmi: [database peraturan BPK (cari nomornya)](https://peraturan.bpk.go.id/)
  - naskah sudah ada di repo: `docs/sumber/2023pp058.pdf` (sha256 69b2e76e54fc…); baca: `pdftotext -layout docs/sumber/2023pp058.pdf -`
- [ ] **PP 20/2026** — Perubahan atas PP 55/2022 (PPh final UMKM)
  - alasan masuk daftar: entri kritis (siklusCekBulan); verifikasi lemah (sumber-sekunder) dan banyak dipakai
  - status registry: berlaku · verifikasi **sumber-sekunder** · dicek 2026-11
  - tautan resmi: [naskah/sumber di daftar](https://peraturan.bpk.go.id/Details/349415/pp-no-20-tahun-2026) · [database peraturan BPK (cari nomornya)](https://peraturan.bpk.go.id/)
  - naskah sudah ada di repo: `docs/sumber/2026pp020.pdf` (sha256 3aadd85768e7…); baca: `pdftotext -layout docs/sumber/2026pp020.pdf -`
  - bagian yang perlu dicocokkan (catatan registry): Ditetapkan 22 April 2026, berlaku sejak itu. Dikonfirmasi lewat pajak.go.id, opini.kemenkeu.go.id, IKPI (Nov 2026): tarif 0,5% tetap; Pasal 59 PP 55/2022 dihapus (batas waktu OP & PT Perorangan hilang); subjek OP, PT Perorangan, Koperasi; peredaran maks Rp4,8 miliar; Rp500 juta bebas khusus OP. Tek…
- [ ] **PMK 81/2024** — Ketentuan perpajakan Coretax (pengganti banyak PMK pelaksana KUP/PPN)
  - alasan masuk daftar: entri kritis (siklusCekBulan); verifikasi lemah (sumber-sekunder) dan banyak dipakai
  - status registry: berlaku · verifikasi **sumber-sekunder** · dicek 2026-11
  - tautan resmi: [JDIH Kemenkeu: diubah/dicabut oleh](https://jdih.kemenkeu.go.id/dok/pmk-81-tahun-2024/evaluasi) · [database peraturan BPK (cari nomornya)](https://peraturan.bpk.go.id/)
  - naskah sudah ada di repo: `docs/sumber/2024pmkeuangan081.pdf` (sha256 b8f385dee2a8…); baca: `pdftotext -layout docs/sumber/2024pmkeuangan081.pdf -`
  - bagian yang perlu dicocokkan (catatan registry): Pasal 179, 373, 375–376 dirujuk dari artikel.
- [ ] **PMK 1/2026** — Perubahan Keempat atas PMK 81/2024 tentang ketentuan perpajakan Coretax
  - alasan masuk daftar: entri kritis (siklusCekBulan); verifikasi lemah (sumber-sekunder) dan banyak dipakai
  - status registry: berlaku · verifikasi **sumber-sekunder** · dicek 2026-11
  - tautan resmi: [naskah/sumber di daftar](https://peraturan.bpk.go.id/Details/342160/pmk-no-1-tahun-2026) · [JDIH Kemenkeu: diubah/dicabut oleh](https://jdih.kemenkeu.go.id/dok/pmk-1-tahun-2026/evaluasi) · [database peraturan BPK (cari nomornya)](https://peraturan.bpk.go.id/)
  - naskah sudah ada di repo: `docs/sumber/2026pmkeuangan001.pdf` (sha256 d2a1ffe926a0…); baca: `pdftotext -layout docs/sumber/2026pmkeuangan001.pdf -`
  - bagian yang perlu dicocokkan (catatan registry): Ditetapkan 22 Januari 2026, berlaku sejak itu; fokus: nilai buku pada restrukturisasi dan syarat kepatuhan. Dicek lewat JDIH/BPK dan ulasan (Nov 2026). PMK 81/2024 sebelumnya diubah PMK 54/2025 (perubahan ketiga). Aturan turunan DJP terkait Coretax terus terbit (mis. PER-8/PJ/2026 soal pembayaran/p…
- [ ] **PP 55/2022** — Penyesuaian Pengaturan di Bidang PPh
  - alasan masuk daftar: verifikasi lemah (sumber-sekunder) dan banyak dipakai
  - status registry: diubah · verifikasi **sumber-sekunder** · dicek 2026-10
  - tautan resmi: [database peraturan BPK (cari nomornya)](https://peraturan.bpk.go.id/)
  - bagian yang perlu dicocokkan (catatan registry): Diubah PP 20/2026.
- [ ] **PMK 131/2024** — Perhitungan PPN dengan DPP nilai lain (11/12)
  - alasan masuk daftar: entri kritis (siklusCekBulan)
  - status registry: berlaku · verifikasi **teks-resmi** · dicek 2026-11
  - tautan resmi: [naskah/sumber di daftar](https://jdih.kemenkeu.go.id/api/download/ad276b82-94bd-4197-b409-af33e2842cd6/2024pmkeuangan131.pdf) · [JDIH Kemenkeu: diubah/dicabut oleh](https://jdih.kemenkeu.go.id/dok/pmk-131-tahun-2024/evaluasi) · [database peraturan BPK (cari nomornya)](https://peraturan.bpk.go.id/)
  - naskah sudah ada di repo: `docs/sumber/pmk131-2024.pdf` (sha256 bd2b45907407…); baca: `pdftotext -layout docs/sumber/pmk131-2024.pdf -`
  - bagian yang perlu dicocokkan (catatan registry): Dibaca dari naskah resmi (docs/sumber/pmk131-2024.pdf, 6 pasal, ditetapkan 31 Des 2024, berlaku 1 Jan 2025). Dicocokkan: Pasal 2(2)-(3) barang mewah = 12% x harga jual/nilai impor; Pasal 3(2)-(3) selain mewah = 12% x 11/12; Pasal 4 pengecualian bila sudah ada nilai lain/besaran tertentu di aturan l…
- [ ] **PMK 111/2025** — Pengawasan Kepatuhan Wajib Pajak (SP2DK), efektif 1 Januari 2026
  - alasan masuk daftar: entri kritis (siklusCekBulan); verifikasi lemah (sumber-sekunder) dan banyak dipakai
  - status registry: berlaku · verifikasi **sumber-sekunder** · dicek 2026-11
  - tautan resmi: [JDIH Kemenkeu: diubah/dicabut oleh](https://jdih.kemenkeu.go.id/dok/pmk-111-tahun-2025/evaluasi) · [database peraturan BPK (cari nomornya)](https://peraturan.bpk.go.id/)
  - naskah sudah ada di repo: `docs/sumber/2025pmkeuangan111.pdf` (sha256 833640847971…); baca: `pdftotext -layout docs/sumber/2025pmkeuangan111.pdf -`
  - bagian yang perlu dicocokkan (catatan registry): Ditetapkan 30 Des 2025, berlaku 1 Jan 2026 (abstrak JDIH). Tanggapan SP2DK 14 hari, dapat diperpanjang 7 hari dengan pemberitahuan tertulis (Pajakku/DDTC/Ortax); belum dicocokkan ke pasal di naskah resmi.
- [ ] **PP 34/2017** — PPh final atas pengalihan dan sewa tanah/bangunan (10%)
  - alasan masuk daftar: verifikasi lemah (sumber-sekunder) dan banyak dipakai
  - status registry: berlaku · verifikasi **sumber-sekunder** · dicek 2026-11
  - tautan resmi: [database peraturan BPK (cari nomornya)](https://peraturan.bpk.go.id/)
  - naskah sudah ada di repo: `docs/sumber/34TAHUN2017PP.pdf` (sha256 2f5af8d0c926…); baca: `pdftotext -layout docs/sumber/34TAHUN2017PP.pdf -`
- [ ] **UU 7/2021** — Harmonisasi Peraturan Perpajakan (HPP)
  - alasan masuk daftar: verifikasi lemah (sumber-sekunder) dan banyak dipakai
  - status registry: berlaku · verifikasi **sumber-sekunder** · dicek 2026-11
  - tautan resmi: [database peraturan BPK (cari nomornya)](https://peraturan.bpk.go.id/)
  - naskah sudah ada di repo: `docs/sumber/7TAHUN2021UU.pdf` (sha256 4e4be3e276bf…); baca: `pdftotext -layout docs/sumber/7TAHUN2021UU.pdf -`
  - bagian yang perlu dicocokkan (catatan registry): Mengubah UU PPh, KUP, PPN; tarif PPh OP 5% s.d. Rp60 juta, PPh Badan 22%, PPN 11%→12%.
- [ ] **PP 9/2022** — PPh final jasa konstruksi (perubahan kedua PP 51/2008)
  - alasan masuk daftar: verifikasi lemah (pengetahuan-umum) dan banyak dipakai
  - status registry: berlaku · verifikasi **pengetahuan-umum** · dicek 2026-10
  - tautan resmi: [database peraturan BPK (cari nomornya)](https://peraturan.bpk.go.id/)
  - bagian yang perlu dicocokkan (catatan registry): Belum diverifikasi sesi ini; rentang tarif 1,75%–6% perlu dicek.
- [ ] **PMK 101/PMK.010/2016** — Penyesuaian PTKP (TK/0 Rp54 juta)
  - alasan masuk daftar: verifikasi lemah (sumber-sekunder) dan banyak dipakai
  - status registry: berlaku · verifikasi **sumber-sekunder** · dicek 2026-11
  - tautan resmi: [JDIH Kemenkeu: diubah/dicabut oleh](https://jdih.kemenkeu.go.id/dok/101-pmk-010-2016/evaluasi) · [database peraturan BPK (cari nomornya)](https://peraturan.bpk.go.id/)
  - bagian yang perlu dicocokkan (catatan registry): WASPADA: per 11 Okt 2026 pemerintah menyatakan akan menyesuaikan PTKP (rencana 2027; besaran dan tanggal berlaku BELUM ditetapkan; belum ada PMK pengganti). Saat aturan baru terbit: ubah PTKP di apps/spt/js/shared/tax-engine.js, jalankan scripts/gen-excel-payroll-data.mjs, perbarui bab 11.6 Modul P…
- [ ] **UU 7/1983** — Pajak Penghasilan (PPh), sebagaimana diubah terakhir dengan UU 7/2021
  - alasan masuk daftar: verifikasi lemah (sumber-sekunder) dan banyak dipakai
  - status registry: diubah · verifikasi **sumber-sekunder** · dicek 2026-10
  - tautan resmi: [database peraturan BPK (cari nomornya)](https://peraturan.bpk.go.id/)
  - bagian yang perlu dicocokkan (catatan registry): Pasal 4, 6, 7, 9, 11, 14, 17, 18, 21, 23, 24, 25, 26, 31E dirujuk; nomor pasal tertentu dari pengetahuan umum.

### C2. Dokumen baru dari pemeriksaan sumber  `[KANDIDAT — belum terverifikasi]`

_Hasil pemeriksaan sumber tidak disertakan pada paket ini. Jalankan `node scripts/regulasi-discover.mjs --json /tmp/d.json` lalu `--discovery /tmp/d.json`._

### C3. Informasi yang belum terverifikasi  `[BELUM TERVERIFIKASI]`

- 47 dari 48 regulasi aktif belum dibaca dari teks resmi; 11 hanya pengetahuan umum: UU 10/1995, UU 17/2006, UU 11/1995, UU 39/2007, PP 60/2010, PP 132/2000, PP 9/2022, PMK 72/2023, PMK 02/PMK.03/2010, PMK 105/PMK.03/2009, PMK 92/PMK.03/2019.
- 9 regulasi aktif sudah punya naskah di `docs/sumber/` tetapi belum `teks-resmi` (tinggal dibaca dan dicocokkan): UU 7/2021, PP 20/2026, PP 34/2017, PP 58/2023, PMK 168/2023, PMK 111/2025, PMK 81/2024, PMK 1/2026, PMK 72/2023.
- Naskah di `docs/sumber/` **tanpa entri registry** (1): 2024pmkeuangan074.pdf. Baca naskahnya, lalu daftarkan entri (status hukum diisi dari naskah, bukan dari dugaan) dan isi `berkas`+`hashDokumen`.
- Field opsional yang masih kosong (diisi dari naskah, jangan ditebak): berlakuMulai 61, periodePajak 61, statusTinjauan 61 entri.
- Subbab materi yang tanggal `reviewed`-nya lama: lihat laporan `check-staleness` pada Issue bulanan.

## D. IMPACT ANALYSIS  `[DATA REPO]` (dari rujukan tertulis di kode)

Dampak dihitung dari berkas yang **menyebut nomor** regulasi. Angka tarif/ambang yang tertanam tanpa menyebut nomor **tidak terdeteksi**: untuk entri kritis periksa juga konstanta di `apps/spt/js/shared/tax-engine.js` dan `apps/spt/js/calculators.js` secara manual. Modul selain SPT hanya dicatat, tidak diubah tanpa alasan langsung.

### PMK 168/2023

- Materi: `apps/spt/data/knowledge-spt.js`
- Rumus: `apps/spt/js/shared/tax-engine.js`
- Formulir: `apps/spt/faktur_bupot/index.html`, `apps/spt/faktur_bupot/script.js`
- Soal & pembahasan: `apps/spt/js/data/form-pembahasan.js`, `apps/spt/modul_pajak/questions.json`, `apps/spt/tax_career/data/questions-pembahasan.js`
- Lainnya: `apps/spt/js/app-main.js`, `apps/spt/modul_pajak/index.html`
- Test yang harus dijalankan: `apps/spt/tests/test-tax-engine.mjs`, `tests/test-payroll-ter.mjs`, `tests/test-regulasi.mjs`
- Modul lain (catat dampak, jangan ubah tanpa alasan langsung): `apps/excel/data/knowledge-excel.js`, `apps/excel/data/payroll-ter.js`, `apps/excel/js/dataset-generator.js`, `apps/excel/js/exercise/karyawan.js`, `apps/excel/js/exercise/penggajian.js`
- Entri kritis: periksa manual konstanta angka di `tax-engine.js`/`calculators.js` dan validasi formulir walau tidak menyebut nomor.

### PP 58/2023

- Materi: `apps/spt/data/knowledge-spt.js`, `apps/spt/js/knowledge-spt.js`
- Rumus: `apps/spt/js/shared/tax-engine.js`
- Formulir: `apps/spt/faktur_bupot/index.html`, `apps/spt/faktur_bupot/script.js`
- Soal & pembahasan: `apps/spt/modul_pajak/questions.json`, `apps/spt/tax_career/data/questions-pembahasan.js`
- Lainnya: `apps/spt/index.html`, `apps/spt/js/app-main.js`, `apps/spt/modul_pajak/index.html`
- Test yang harus dijalankan: `apps/spt/tests/test-tax-engine.mjs`, `tests/test-regulasi.mjs`
- Modul lain (catat dampak, jangan ubah tanpa alasan langsung): `apps/excel/data/knowledge-excel.js`, `apps/excel/data/payroll-ter.js`
- Entri kritis: periksa manual konstanta angka di `tax-engine.js`/`calculators.js` dan validasi formulir walau tidak menyebut nomor.

### PP 20/2026

- Materi: `apps/spt/data/knowledge-spt.js`, `apps/spt/js/knowledge-spt.js`
- Rumus: `apps/spt/js/shared/tax-engine.js`
- Soal & pembahasan: `apps/spt/js/data/form-pembahasan.js`, `apps/spt/js/data/kasus-spt.js`, `apps/spt/modul_pajak/questions.json`
- Lainnya: `apps/spt/index.html`, `apps/spt/js/app-main.js`, `apps/spt/modul_pajak/index.html`
- Test yang harus dijalankan: `tests/test-regulasi.mjs`
- Entri kritis: periksa manual konstanta angka di `tax-engine.js`/`calculators.js` dan validasi formulir walau tidak menyebut nomor.

### PMK 81/2024

- Materi: `apps/spt/data/knowledge-spt.js`
- Formulir: `apps/spt/faktur_bupot/index.html`, `apps/spt/faktur_bupot/script.js`
- Soal & pembahasan: `apps/spt/modul_pajak/questions.json`, `apps/spt/tax_career/data/questions-pembahasan.js`
- Lainnya: `apps/spt/modul_pajak/index.html`, `apps/spt/tax_career/data/tracks.js`
- Test yang harus dijalankan: `tests/test-regulasi.mjs`
- Entri kritis: periksa manual konstanta angka di `tax-engine.js`/`calculators.js` dan validasi formulir walau tidak menyebut nomor.

### PMK 1/2026

- Materi: `apps/spt/data/knowledge-spt.js`
- Formulir: `apps/spt/faktur_bupot/index.html`, `apps/spt/faktur_bupot/script.js`
- Soal & pembahasan: `apps/spt/tax_career/data/questions-pembahasan.js`
- Lainnya: `apps/spt/tax_career/data/tracks.js`
- Test yang harus dijalankan: `tests/test-discovery.mjs`, `tests/test-regulasi.mjs`
- Entri kritis: periksa manual konstanta angka di `tax-engine.js`/`calculators.js` dan validasi formulir walau tidak menyebut nomor.

### PP 55/2022

- Materi: `apps/spt/data/knowledge-spt.js`, `apps/spt/js/knowledge-spt.js`
- Rumus: `apps/spt/js/shared/tax-engine.js`
- Formulir: `apps/spt/js/app-form1771.js`
- Soal & pembahasan: `apps/spt/js/data/form-pembahasan.js`, `apps/spt/js/data/kasus-spt.js`, `apps/spt/modul_pajak/questions.json`
- Lainnya: `apps/spt/index.html`, `apps/spt/js/app-main.js`, `apps/spt/modul_pajak/index.html`
- Test yang harus dijalankan: `apps/spt/tests/test-tax-engine.mjs`, `tests/test-discovery.mjs`

### PMK 131/2024

- Materi: `apps/spt/data/knowledge-spt.js`, `apps/spt/js/knowledge-spt.js`
- Formulir: `apps/spt/faktur_bupot/index.html`, `apps/spt/faktur_bupot/script.js`
- Soal & pembahasan: `apps/spt/modul_pajak/questions.json`
- Lainnya: `apps/spt/index.html`, `apps/spt/modul_pajak/index.html`
- Test yang harus dijalankan: `apps/accounting/tests/test-tax-module.mjs`, `tests/test-discovery.mjs`, `tests/test-regulasi.mjs`, `tests/test-rencana-ai.mjs`
- Modul lain (catat dampak, jangan ubah tanpa alasan langsung): `apps/accounting/data/taxCaseStudies.js`, `apps/accounting/js/tax/taxConstants.js`, `apps/accounting/js/tax/taxState.js`
- Entri kritis: periksa manual konstanta angka di `tax-engine.js`/`calculators.js` dan validasi formulir walau tidak menyebut nomor.

### PMK 111/2025

- Materi: `apps/spt/data/knowledge-spt.js`
- Soal & pembahasan: `apps/spt/tax_career/data/questions-pembahasan.js`
- Test yang harus dijalankan: `tests/test-regulasi.mjs`
- Entri kritis: periksa manual konstanta angka di `tax-engine.js`/`calculators.js` dan validasi formulir walau tidak menyebut nomor.

### PP 34/2017

- Materi: `apps/spt/data/knowledge-spt.js`
- Formulir: `apps/spt/faktur_bupot/script.js`
- Soal & pembahasan: `apps/spt/js/data/form-pembahasan.js`, `apps/spt/js/data/kasus-spt.js`, `apps/spt/modul_pajak/questions.json`, `apps/spt/tax_career/data/questions-pembahasan.js`
- Lainnya: `apps/spt/modul_pajak/index.html`

### UU 7/2021

- Materi: `apps/spt/data/knowledge-spt.js`
- Soal & pembahasan: `apps/spt/modul_pajak/questions.json`, `apps/spt/tax_career/data/questions-pembahasan.js`
- Lainnya: `apps/spt/modul_pajak/index.html`
- Test yang harus dijalankan: `tests/test-knowledge-schema.mjs`, `tests/test-regulasi.mjs`
- Modul lain (catat dampak, jangan ubah tanpa alasan langsung): `apps/accounting/data/knowledge-accounting.js`, `apps/excel/data/knowledge-excel.js`

### PP 9/2022

- Formulir: `apps/spt/faktur_bupot/script.js`
- Soal & pembahasan: `apps/spt/modul_pajak/questions.json`
- Lainnya: `apps/spt/modul_pajak/index.html`

### PMK 101/PMK.010/2016

- Materi: `apps/spt/data/knowledge-spt.js`
- Soal & pembahasan: `apps/spt/js/data/form-pembahasan.js`
- Test yang harus dijalankan: `tests/test-regulasi.mjs`
- Modul lain (catat dampak, jangan ubah tanpa alasan langsung): `apps/excel/data/knowledge-excel.js`, `apps/excel/data/payroll-ter.js`, `apps/excel/js/exercise/penggajian.js`

### UU 7/1983

- Materi: `apps/spt/data/knowledge-spt.js`
- Soal & pembahasan: `apps/spt/modul_pajak/questions.json`, `apps/spt/tax_career/data/questions-pembahasan.js`
- Lainnya: `apps/spt/modul_pajak/index.html`
- Modul lain (catat dampak, jangan ubah tanpa alasan langsung): `apps/accounting/data/knowledge-accounting.js`

## E. EXECUTION PLAN

### Urutan pekerjaan

1. Buat branch `regulasi/2026-12` dari `main`.
2. Kerjakan C1 satu per satu, mulai dari yang teratas. Untuk tiap regulasi: buka naskah resmi, cocokkan angka/pasal/tanggal berlaku dengan berkas di bagian D, cek halaman "diubah/dicabut oleh". Simpan naskah di `docs/sumber/` bila dibaca dari PDF.
3. Untuk tiap kandidat di C2: tentukan relevan atau tidak dari naskahnya. Relevan → daftarkan di `scripts/regulasi-terpantau.json` (status hukum diisi berdasarkan naskah, regulasi lama tetap dipertahankan sebagai `historis`/`diubah`). Tidak relevan → catat `ditolak` + `alasan` di `scripts/regulasi-kandidat.json`.
4. Bila materi/rumus/formulir/validasi/soal tidak cocok dengan naskah: perbaiki berkas kandidat di bawah; tiap materi yang diubah harus menyebut dasar hukumnya.
5. Perbarui entri registry (`terakhirDicek`, `verifikasi`, `status`, `digantiOleh`, `catatan`) hanya untuk yang benar-benar dibaca. Isi juga `berlakuMulai`, `periodePajak`, dan `statusTinjauan` bila naskahnya menyatakan; bila naskah baru disimpan di `docs/sumber/`, isi `berkas` + `hashDokumen` (`sha256sum`). Regulasi lama tidak dihapus: ubah `status`/`digantiOleh`.
6. Bila ada berkas di `apps/spt` yang berubah: naikkan versi cache `sim-spt-shell-v38-gamelan` di `apps/spt/sw.js`.
7. Jalankan semua tes (di bawah), perbaiki sampai hijau, lalu buka Pull Request ke `main` dengan Laporan Penyelesaian (bagian F) di deskripsinya. Pemilik repo menyetujui sebelum merge.

### Daftar berkas kandidat  `[DATA REPO]`

- **Materi**: `apps/spt/data/knowledge-spt.js`, `apps/spt/js/knowledge-spt.js`
- **Rumus**: `apps/spt/js/shared/tax-engine.js`
- **Formulir**: `apps/spt/faktur_bupot/index.html`, `apps/spt/faktur_bupot/script.js`, `apps/spt/js/app-form1771.js`
- **Soal & pembahasan**: `apps/spt/js/data/form-pembahasan.js`, `apps/spt/js/data/kasus-spt.js`, `apps/spt/modul_pajak/questions.json`, `apps/spt/tax_career/data/questions-pembahasan.js`
- **Lainnya**: `apps/spt/index.html`, `apps/spt/js/app-main.js`, `apps/spt/modul_pajak/index.html`, `apps/spt/tax_career/data/tracks.js`

### Persyaratan implementasi

- Perubahan sekecil mungkin yang didukung naskah; satu commit per regulasi bila memungkinkan, pesan commit memuat nomor regulasi.
- Regulasi historis tetap tersedia; jangan menghapus entri lama karena ada regulasi baru.
- Tanpa dependensi baru berbayar; tanpa secret tambahan.

### Persyaratan pengujian (hanya perintah yang ada di repo ini)

- `npm test --prefix apps/spt`
- `node scripts/check-staleness.mjs`
- `node scripts/regulasi-review-pack.mjs --stdout`
- `node tests/test-regulasi.mjs`
- `node tests/test-discovery.mjs`
- `node scripts/check-knowledge.mjs`
- `node tests/test-pembahasan-angka.mjs`
- `node scripts/check-all.mjs`

### Acceptance criteria

- [ ] Setiap perubahan materi/rumus/soal dapat ditelusuri ke nomor regulasi dan pasal yang dibaca dari naskah.
- [ ] Registry tetap valid; `verifikasi: "teks-resmi"` hanya untuk yang naskahnya dibaca.
- [ ] Regulasi historis masih ada.
- [ ] Semua perintah uji di atas lulus (bukti keluaran dilampirkan di F).
- [ ] CI pada Pull Request hijau; pemilik repo menyetujui.

## F. COMPLETION REPORT  (diisi AI setelah bekerja; kosongkan yang tidak dikerjakan, jangan mengarang)

### Perubahan yang dilakukan

| Berkas | Perubahan | Regulasi |
|---|---|---|
| | | |

### Dasar hukum

| Regulasi | Pasal/bagian yang dibaca | Naskah dibaca dari | Label (DATA/KANDIDAT/BELUM TERVERIFIKASI) |
|---|---|---|---|
| | | | |

### Hasil pengujian

| Perintah | Hasil (lulus/gagal) | Ringkasan keluaran |
|---|---|---|
| `npm test --prefix apps/spt` | | |
| `node scripts/check-staleness.mjs` | | |
| `node scripts/regulasi-review-pack.mjs --stdout` | | |
| `node tests/test-regulasi.mjs` | | |
| `node tests/test-discovery.mjs` | | |
| `node scripts/check-knowledge.mjs` | | |
| `node tests/test-pembahasan-angka.mjs` | | |
| `node scripts/check-all.mjs` | | |

### Perubahan yang belum disetujui / menunggu pemilik repo

- 

### Masalah yang belum terselesaikan

- 
