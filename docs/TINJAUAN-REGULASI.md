# Paket tinjauan regulasi untuk ahli

_Dibuat otomatis oleh `node scripts/regulasi-review-pack.mjs` pada 2026-12-01. Jangan disunting tangan; jalankan ulang skripnya._

> **Dokumen ini bukan hasil verifikasi dampak materi.** Ia hanya mengurutkan pekerjaan berdasarkan registry dan dependensi proyek. JDIH Kemenkeu, JDIHN, dan Database Peraturan BPK adalah sumber primer resmi pemerintah; hasil pembacaan otomatis dari portal tersebut tetap tidak mengubah registry, status hukum, atau materi. Status `teks-resmi` hanya boleh diisi setelah ahli membaca naskah asli dan mencatat dasar pemeriksaannya.

## Ringkasan

| Ukuran | Jumlah |
|---|---:|
| Regulasi terdaftar | 61 |
| Aktif (bukan historis/dicabut) | 48 |
| Sudah diverifikasi dari teks resmi | 1 |
| Dipakai materi dan **belum** teks resmi | 45 |
| — di antaranya hanya pengetahuan umum | 11 |
| Sengaja dipantau, belum dirujuk materi | 2 |

## Cara meninjau satu entri

1. Buka tautan sumber. Baca **naskah aslinya**, bukan ringkasan media atau slide.
2. Cocokkan setiap angka, tarif, ambang, pasal, dan tanggal berlaku yang dipakai materi dengan naskah. Berkas yang memakainya tertera di tiap butir.
3. Cek halaman "evaluasi" JDIH: apakah sudah diubah atau dicabut sejak terakhir dicek?
4. Bila cocok: di `scripts/regulasi-terpantau.json` ubah `verifikasi` menjadi `"teks-resmi"` dan `terakhirDicek` ke bulan ini (`YYYY-MM`). Simpan naskah di `docs/sumber/`.
5. Bila tidak cocok: perbaiki materi/soal/pembahasan dahulu, jalankan tes angka (`node tests/test-pembahasan-angka.mjs`, `npm test --prefix apps/spt`), baru perbarui daftar.
6. Jalankan `node scripts/check-staleness.mjs` dan `node tests/test-regulasi.mjs` sebelum commit.

## Prioritas 1 — 12 regulasi (verifikasi terlemah dan paling banyak dipakai)

- [ ] **PMK 168/2023** — Pelaksanaan PP 58/2023 (PPh 21 TER, biaya jabatan)
  - status: berlaku · verifikasi: **sumber-sekunder** · terakhir dicek 2026-11 (1 bln lalu; siklus 1 bln) · modul: SPT, Excel
  - dipakai di: app-main.js, form-pembahasan.js, index.html, knowledge-excel.js, knowledge-spt.js, questions-pembahasan.js, questions.json, script.js, tax-engine.js
  - catatan di daftar: Tabel TER A/B/C (44/40/41 lapisan), tarif Pasal 17, biaya jabatan, dan contoh hitung dicocokkan baris demi baris dengan slide resmi DJP "PMK 168 Tahun 2023 tentang PPh Pasal 21 TER" (pajak.go.id) pada 12 Okt 2026 — bukan dengan naskah PMK; tests/test-payroll-ter.mjs menjaga kecocokan. Latihan Penggajian di generator Excel bergantung pada ini.
  - sumber: [JDIH Kemenkeu: diubah/dicabut oleh](https://jdih.kemenkeu.go.id/dok/pmk-168-tahun-2023/evaluasi) · [database peraturan BPK (cari nomornya)](https://peraturan.bpk.go.id/)

- [ ] **PP 58/2023** — Tarif PPh Pasal 21 (TER)
  - status: berlaku · verifikasi: **sumber-sekunder** · terakhir dicek 2026-11 (1 bln lalu; siklus 1 bln) · modul: SPT, Excel
  - dipakai di: app-main.js, index.html, knowledge-excel.js, knowledge-spt.js, questions-pembahasan.js, questions.json, script.js, tax-engine.js
  - sumber: [database peraturan BPK (cari nomornya)](https://peraturan.bpk.go.id/)

- [ ] **PP 20/2026** — Perubahan atas PP 55/2022 (PPh final UMKM)
  - status: berlaku · verifikasi: **sumber-sekunder** · terakhir dicek 2026-11 (1 bln lalu; siklus 1 bln) · modul: SPT
  - dipakai di: app-main.js, form-pembahasan.js, index.html, kasus-spt.js, knowledge-spt.js, questions.json, tax-engine.js
  - catatan di daftar: Ditetapkan 22 April 2026, berlaku sejak itu. Dikonfirmasi lewat pajak.go.id, opini.kemenkeu.go.id, IKPI (Nov 2026): tarif 0,5% tetap; Pasal 59 PP 55/2022 dihapus (batas waktu OP & PT Perorangan hilang); subjek OP, PT Perorangan, Koperasi; peredaran maks Rp4,8 miliar; Rp500 juta bebas khusus OP. Teks resmi belum dibuka (PDF menolak akses otomatis): cocokkan Pasal II peralihan dan jangka waktu koperasi dengan teks res…
  - sumber: [naskah/sumber di daftar](https://peraturan.bpk.go.id/Details/349415/pp-no-20-tahun-2026) · [database peraturan BPK (cari nomornya)](https://peraturan.bpk.go.id/)

- [ ] **PMK 81/2024** — Ketentuan perpajakan Coretax (pengganti banyak PMK pelaksana KUP/PPN)
  - status: berlaku · verifikasi: **sumber-sekunder** · terakhir dicek 2026-11 (1 bln lalu; siklus 1 bln) · modul: SPT
  - dipakai di: index.html, knowledge-spt.js, questions-pembahasan.js, questions.json, script.js, tracks.js
  - catatan di daftar: Pasal 179, 373, 375–376 dirujuk dari artikel.
  - sumber: [JDIH Kemenkeu: diubah/dicabut oleh](https://jdih.kemenkeu.go.id/dok/pmk-81-tahun-2024/evaluasi) · [database peraturan BPK (cari nomornya)](https://peraturan.bpk.go.id/)

- [ ] **PMK 1/2026** — Perubahan Keempat atas PMK 81/2024 tentang ketentuan perpajakan Coretax
  - status: berlaku · verifikasi: **sumber-sekunder** · terakhir dicek 2026-11 (1 bln lalu; siklus 1 bln) · modul: SPT
  - dipakai di: index.html, knowledge-spt.js, questions-pembahasan.js, script.js, tracks.js
  - catatan di daftar: Ditetapkan 22 Januari 2026, berlaku sejak itu; fokus: nilai buku pada restrukturisasi dan syarat kepatuhan. Dicek lewat JDIH/BPK dan ulasan (Nov 2026). PMK 81/2024 sebelumnya diubah PMK 54/2025 (perubahan ketiga). Aturan turunan DJP terkait Coretax terus terbit (mis. PER-8/PJ/2026 soal pembayaran/penyetoran, PER-12/PJ/2026 soal pembetulan SPT Masa PPh 21/26 berlaku 1 Okt 2026) — cek bila materi menyebut tata cara te…
  - sumber: [naskah/sumber di daftar](https://peraturan.bpk.go.id/Details/342160/pmk-no-1-tahun-2026) · [JDIH Kemenkeu: diubah/dicabut oleh](https://jdih.kemenkeu.go.id/dok/pmk-1-tahun-2026/evaluasi) · [database peraturan BPK (cari nomornya)](https://peraturan.bpk.go.id/)

- [ ] **PP 55/2022** — Penyesuaian Pengaturan di Bidang PPh
  - status: diubah · verifikasi: **sumber-sekunder** · terakhir dicek 2026-10 (2 bln lalu; siklus 3 bln) · modul: SPT
  - dipakai di: app-form1771.js, app-main.js, form-pembahasan.js, index.html, kasus-spt.js, knowledge-spt.js, questions.json, tax-engine.js
  - catatan di daftar: Diubah PP 20/2026.
  - sumber: [database peraturan BPK (cari nomornya)](https://peraturan.bpk.go.id/)

- [ ] **PMK 111/2025** — Pengawasan Kepatuhan Wajib Pajak (SP2DK), efektif 1 Januari 2026
  - status: berlaku · verifikasi: **sumber-sekunder** · terakhir dicek 2026-11 (1 bln lalu; siklus 1 bln) · modul: SPT
  - dipakai di: knowledge-spt.js, questions-pembahasan.js
  - catatan di daftar: Ditetapkan 30 Des 2025, berlaku 1 Jan 2026 (abstrak JDIH). Tanggapan SP2DK 14 hari, dapat diperpanjang 7 hari dengan pemberitahuan tertulis (Pajakku/DDTC/Ortax); belum dicocokkan ke pasal di naskah resmi.
  - sumber: [JDIH Kemenkeu: diubah/dicabut oleh](https://jdih.kemenkeu.go.id/dok/pmk-111-tahun-2025/evaluasi) · [database peraturan BPK (cari nomornya)](https://peraturan.bpk.go.id/)

- [ ] **PP 34/2017** — PPh final atas pengalihan dan sewa tanah/bangunan (10%)
  - status: berlaku · verifikasi: **sumber-sekunder** · terakhir dicek 2026-11 (1 bln lalu; siklus 3 bln) · modul: SPT
  - dipakai di: form-pembahasan.js, index.html, kasus-spt.js, knowledge-spt.js, questions-pembahasan.js, questions.json, script.js
  - sumber: [database peraturan BPK (cari nomornya)](https://peraturan.bpk.go.id/)

- [ ] **UU 7/2021** — Harmonisasi Peraturan Perpajakan (HPP)
  - status: berlaku · verifikasi: **sumber-sekunder** · terakhir dicek 2026-11 (1 bln lalu; siklus 12 bln) · modul: SPT, Accounting
  - dipakai di: index.html, knowledge-accounting.js, knowledge-excel.js, knowledge-spt.js, questions-pembahasan.js, questions.json
  - catatan di daftar: Mengubah UU PPh, KUP, PPN; tarif PPh OP 5% s.d. Rp60 juta, PPh Badan 22%, PPN 11%→12%.
  - sumber: [database peraturan BPK (cari nomornya)](https://peraturan.bpk.go.id/)

- [ ] **PP 9/2022** — PPh final jasa konstruksi (perubahan kedua PP 51/2008)
  - status: berlaku · verifikasi: **pengetahuan-umum** · terakhir dicek 2026-10 (2 bln lalu; siklus 3 bln) · modul: SPT
  - dipakai di: index.html, questions.json, script.js
  - catatan di daftar: Belum diverifikasi sesi ini; rentang tarif 1,75%–6% perlu dicek.
  - sumber: [database peraturan BPK (cari nomornya)](https://peraturan.bpk.go.id/)

- [ ] **UU 7/1983** — Pajak Penghasilan (PPh), sebagaimana diubah terakhir dengan UU 7/2021
  - status: diubah · verifikasi: **sumber-sekunder** · terakhir dicek 2026-10 (2 bln lalu; siklus 12 bln) · modul: SPT, Accounting
  - dipakai di: index.html, knowledge-accounting.js, knowledge-spt.js, questions-pembahasan.js, questions.json
  - catatan di daftar: Pasal 4, 6, 7, 9, 11, 14, 17, 18, 21, 23, 24, 25, 26, 31E dirujuk; nomor pasal tertentu dari pengetahuan umum.
  - sumber: [database peraturan BPK (cari nomornya)](https://peraturan.bpk.go.id/)

- [ ] **PP 132/2000** — PPh atas hadiah undian (25%)
  - status: berlaku · verifikasi: **pengetahuan-umum** · terakhir dicek 2026-10 (2 bln lalu; siklus 3 bln) · modul: SPT
  - dipakai di: index.html, questions.json
  - catatan di daftar: Belum diverifikasi sesi ini.
  - sumber: [database peraturan BPK (cari nomornya)](https://peraturan.bpk.go.id/)

## Prioritas 2 — 33 regulasi

- [ ] **UU 10/1995** — Kepabeanan (UU Kepabeanan), diubah UU 17/2006
  - status: diubah · verifikasi: **pengetahuan-umum** · terakhir dicek 2026-10 (2 bln lalu; siklus 12 bln) · modul: SPT
  - dipakai di: index.html, questions.json
  - catatan di daftar: Diubah UU 17/2006; belum diverifikasi sesi ini.
  - sumber: [database peraturan BPK (cari nomornya)](https://peraturan.bpk.go.id/)

- [ ] **UU 11/1995** — Cukai (UU Cukai), diubah UU 39/2007
  - status: diubah · verifikasi: **pengetahuan-umum** · terakhir dicek 2026-10 (2 bln lalu; siklus 12 bln) · modul: SPT
  - dipakai di: index.html, questions.json
  - catatan di daftar: Diubah UU 39/2007; belum diverifikasi sesi ini.
  - sumber: [database peraturan BPK (cari nomornya)](https://peraturan.bpk.go.id/)

- [ ] **UU 17/2006** — Perubahan UU Kepabeanan
  - status: berlaku · verifikasi: **pengetahuan-umum** · terakhir dicek 2026-10 (2 bln lalu; siklus 12 bln) · modul: SPT
  - dipakai di: index.html, questions.json
  - catatan di daftar: Belum diverifikasi sesi ini.
  - sumber: [database peraturan BPK (cari nomornya)](https://peraturan.bpk.go.id/)

- [ ] **UU 39/2007** — Perubahan UU Cukai
  - status: berlaku · verifikasi: **pengetahuan-umum** · terakhir dicek 2026-10 (2 bln lalu; siklus 12 bln) · modul: SPT
  - dipakai di: index.html, questions.json
  - catatan di daftar: Belum diverifikasi sesi ini.
  - sumber: [database peraturan BPK (cari nomornya)](https://peraturan.bpk.go.id/)

- [ ] **PMK 141/PMK.03/2015** — Jenis jasa lain objek PPh Pasal 23
  - status: berlaku · verifikasi: **sumber-sekunder** · terakhir dicek 2026-10 (2 bln lalu; siklus 3 bln) · modul: SPT
  - dipakai di: index.html, knowledge-spt.js, questions-pembahasan.js, questions.json, script.js
  - sumber: [JDIH Kemenkeu: diubah/dicabut oleh](https://jdih.kemenkeu.go.id/dok/141-pmk-03-2015/evaluasi) · [database peraturan BPK (cari nomornya)](https://peraturan.bpk.go.id/)

- [ ] **PMK 02/PMK.03/2010** — Biaya entertainment, representasi, jamuan tamu (daftar nominatif)
  - status: berlaku · verifikasi: **pengetahuan-umum** · terakhir dicek 2026-10 (2 bln lalu; siklus 3 bln) · modul: SPT
  - dipakai di: questions-pembahasan.js
  - catatan di daftar: Belum diverifikasi sesi ini.
  - sumber: [JDIH Kemenkeu: diubah/dicabut oleh](https://jdih.kemenkeu.go.id/dok/02-pmk-03-2010/evaluasi) · [database peraturan BPK (cari nomornya)](https://peraturan.bpk.go.id/)

- [ ] **PMK 105/PMK.03/2009** — Piutang tak tertagih yang dapat dikurangkan
  - status: berlaku · verifikasi: **pengetahuan-umum** · terakhir dicek 2026-10 (2 bln lalu; siklus 3 bln) · modul: Accounting
  - dipakai di: knowledge-accounting.js
  - catatan di daftar: Belum diverifikasi sesi ini.
  - sumber: [JDIH Kemenkeu: diubah/dicabut oleh](https://jdih.kemenkeu.go.id/dok/105-pmk-03-2009/evaluasi) · [database peraturan BPK (cari nomornya)](https://peraturan.bpk.go.id/)

- [ ] **PMK 72/2023** — Pembaruan pengelompokan harta penyusutan fiskal
  - status: berlaku · verifikasi: **pengetahuan-umum** · terakhir dicek 2026-10 (2 bln lalu; siklus 3 bln) · modul: SPT
  - dipakai di: knowledge-spt.js
  - catatan di daftar: Belum diverifikasi sesi ini.
  - sumber: [JDIH Kemenkeu: diubah/dicabut oleh](https://jdih.kemenkeu.go.id/dok/pmk-72-tahun-2023/evaluasi) · [database peraturan BPK (cari nomornya)](https://peraturan.bpk.go.id/)

- [ ] **PMK 92/PMK.03/2019** — PPh Pasal 22 atas penjualan barang sangat mewah (5%)
  - status: berlaku · verifikasi: **pengetahuan-umum** · terakhir dicek 2026-11 (1 bln lalu; siklus 3 bln) · modul: SPT
  - dipakai di: script.js
  - catatan di daftar: Masih dirujuk ulasan 2026 sebagai dasar PPh 22 barang sangat mewah; belum dibuka teks resminya.
  - sumber: [JDIH Kemenkeu: diubah/dicabut oleh](https://jdih.kemenkeu.go.id/dok/92-pmk-03-2019/evaluasi) · [database peraturan BPK (cari nomornya)](https://peraturan.bpk.go.id/)

- [ ] **PP 60/2010** — Zakat/sumbangan keagamaan wajib sebagai pengurang penghasilan bruto
  - status: berlaku · verifikasi: **pengetahuan-umum** · terakhir dicek 2026-10 (2 bln lalu; siklus 3 bln) · modul: SPT
  - dipakai di: form-pembahasan.js
  - catatan di daftar: Belum diverifikasi sesi ini.
  - sumber: [database peraturan BPK (cari nomornya)](https://peraturan.bpk.go.id/)

- [ ] **UU 8/1983** — Pajak Pertambahan Nilai dan PPnBM, diubah UU 7/2021
  - status: diubah · verifikasi: **sumber-sekunder** · terakhir dicek 2026-10 (2 bln lalu; siklus 12 bln) · modul: SPT
  - dipakai di: index.html, knowledge-spt.js, questions-pembahasan.js, questions.json
  - catatan di daftar: Pasal 5, 7, 8A, 9, 13 dirujuk; daftar Pajak Masukan tak dapat dikreditkan (Pasal 9 ayat (8)) tidak lengkap.
  - sumber: [database peraturan BPK (cari nomornya)](https://peraturan.bpk.go.id/)

- [ ] **PMK 101/PMK.010/2016** — Penyesuaian PTKP (TK/0 Rp54 juta)
  - status: berlaku · verifikasi: **sumber-sekunder** · terakhir dicek 2026-11 (1 bln lalu; siklus 3 bln) · modul: SPT, Excel
  - dipakai di: form-pembahasan.js, knowledge-excel.js, knowledge-spt.js
  - catatan di daftar: WASPADA: per 11 Okt 2026 pemerintah menyatakan akan menyesuaikan PTKP (rencana 2027; besaran dan tanggal berlaku BELUM ditetapkan; belum ada PMK pengganti). Saat aturan baru terbit: ubah PTKP di apps/spt/js/shared/tax-engine.js, jalankan scripts/gen-excel-pay…
  - sumber: [JDIH Kemenkeu: diubah/dicabut oleh](https://jdih.kemenkeu.go.id/dok/101-pmk-010-2016/evaluasi) · [database peraturan BPK (cari nomornya)](https://peraturan.bpk.go.id/)

- [ ] **PSAK 201** — Penyajian Laporan Keuangan (dahulu PSAK 1)
  - status: berlaku · verifikasi: **sumber-sekunder** · terakhir dicek 2026-10 (2 bln lalu; siklus 12 bln) · modul: Accounting
  - dipakai di: aiTutor.js, knowledge-accounting.js, validationEngine.js
  - catatan di daftar: Penomoran baru efektif 1 Januari 2024 (dokumen komparasi IAI). Isi paragraf dari pengetahuan umum (IAS).
  - sumber: [naskah/sumber di daftar](https://web.iaiglobal.or.id/assets/files/file_publikasi/Komparasi%20Perubahan%20Penomoran%20PSAK%20ISAK%20SAK%20Indonesia_FINAL.pdf)

- [ ] **PSAK 212** — Pajak Penghasilan (dahulu PSAK 46)
  - status: berlaku · verifikasi: **sumber-sekunder** · terakhir dicek 2026-10 (2 bln lalu; siklus 12 bln) · modul: Accounting
  - dipakai di: knowledge-accounting.js, knowledge-spt.js, questions-pembahasan.js
  - catatan di daftar: Penomoran baru efektif 1 Januari 2024 (dokumen komparasi IAI). Isi paragraf dari pengetahuan umum (IAS).
  - sumber: [naskah/sumber di daftar](https://web.iaiglobal.or.id/assets/files/file_publikasi/Komparasi%20Perubahan%20Penomoran%20PSAK%20ISAK%20SAK%20Indonesia_FINAL.pdf)

- [ ] **PSAK 216** — Aset Tetap (dahulu PSAK 16)
  - status: berlaku · verifikasi: **sumber-sekunder** · terakhir dicek 2026-10 (2 bln lalu; siklus 12 bln) · modul: Accounting
  - dipakai di: aiTutor.js, knowledge-accounting.js, knowledge-spt.js
  - catatan di daftar: Penomoran baru efektif 1 Januari 2024 (dokumen komparasi IAI). Isi paragraf dari pengetahuan umum (IAS).
  - sumber: [naskah/sumber di daftar](https://web.iaiglobal.or.id/assets/files/file_publikasi/Komparasi%20Perubahan%20Penomoran%20PSAK%20ISAK%20SAK%20Indonesia_FINAL.pdf)

- [ ] **PMK 250/PMK.03/2008** — Biaya jabatan dan biaya pensiun
  - status: berlaku · verifikasi: **sumber-sekunder** · terakhir dicek 2026-10 (2 bln lalu; siklus 3 bln) · modul: SPT
  - dipakai di: form-pembahasan.js, knowledge-spt.js
  - sumber: [naskah/sumber di daftar](https://jdih.kemenkeu.go.id/api/download/fulltext/2008/250~PMK.03~2008Per.htm) · [JDIH Kemenkeu: diubah/dicabut oleh](https://jdih.kemenkeu.go.id/dok/250-pmk-03-2008/evaluasi) · [database peraturan BPK (cari nomornya)](https://peraturan.bpk.go.id/)

- [ ] **PP 131/2000** — PPh atas bunga deposito dan tabungan (20%)
  - status: diubah · verifikasi: **sumber-sekunder** · terakhir dicek 2026-10 (2 bln lalu; siklus 3 bln) · modul: SPT
  - dipakai di: index.html, questions.json
  - catatan di daftar: Tarif umum 20% dikonfirmasi rujukan sekunder lama; tarif lebih rendah untuk kondisi tertentu (mis. devisa hasil ekspor) tidak dirinci. Tinjau ulang dengan teks resmi.
  - sumber: [database peraturan BPK (cari nomornya)](https://peraturan.bpk.go.id/)

- [ ] **PSAK 115** — Pendapatan dari Kontrak dengan Pelanggan (dahulu PSAK 72)
  - status: berlaku · verifikasi: **sumber-sekunder** · terakhir dicek 2026-10 (2 bln lalu; siklus 12 bln) · modul: Accounting
  - dipakai di: aiTutor.js, knowledge-accounting.js
  - catatan di daftar: Penomoran baru efektif 1 Januari 2024 (dokumen komparasi IAI). Isi paragraf dari pengetahuan umum (IAS).
  - sumber: [naskah/sumber di daftar](https://web.iaiglobal.or.id/assets/files/file_publikasi/Komparasi%20Perubahan%20Penomoran%20PSAK%20ISAK%20SAK%20Indonesia_FINAL.pdf)

- [ ] **UU 1/2022** — Hubungan Keuangan antara Pusat dan Daerah (HKPD)
  - status: berlaku · verifikasi: **sumber-sekunder** · terakhir dicek 2026-10 (2 bln lalu; siklus 12 bln) · modul: SPT
  - dipakai di: index.html, questions.json
  - catatan di daftar: PBJT, PBB-P2, BPHTB, reklame, PKB; tarif ditetapkan Perda (batas atas di UU).
  - sumber: [database peraturan BPK (cari nomornya)](https://peraturan.bpk.go.id/)

- [ ] **UU 10/2020** — Bea Meterai
  - status: berlaku · verifikasi: **sumber-sekunder** · terakhir dicek 2026-10 (2 bln lalu; siklus 12 bln) · modul: SPT
  - dipakai di: index.html, questions.json
  - catatan di daftar: Tarif tunggal Rp10.000; dokumen nilai uang > Rp5 juta; dokumen tanpa meterai tetap sah perdata.
  - sumber: [database peraturan BPK (cari nomornya)](https://peraturan.bpk.go.id/)

- [ ] **UU 12/1985** — Pajak Bumi dan Bangunan
  - status: diubah · verifikasi: **sumber-sekunder** · terakhir dicek 2026-10 (2 bln lalu; siklus 12 bln) · modul: SPT
  - dipakai di: index.html, questions.json
  - catatan di daftar: Diubah UU 12/1994; PBB-P3 tetap pajak pusat.
  - sumber: [database peraturan BPK (cari nomornya)](https://peraturan.bpk.go.id/)

- [ ] **UU 12/1994** — Perubahan UU PBB
  - status: berlaku · verifikasi: **sumber-sekunder** · terakhir dicek 2026-10 (2 bln lalu; siklus 12 bln) · modul: SPT
  - dipakai di: index.html, questions.json
  - sumber: [database peraturan BPK (cari nomornya)](https://peraturan.bpk.go.id/)

- [ ] **UU 6/1983** — Ketentuan Umum dan Tata Cara Perpajakan (KUP), diubah UU 7/2021
  - status: diubah · verifikasi: **sumber-sekunder** · terakhir dicek 2026-10 (2 bln lalu; siklus 12 bln) · modul: SPT
  - dipakai di: knowledge-spt.js, questions-pembahasan.js
  - catatan di daftar: Pasal 3, 7, 8, 9, 12, 13–15, 19, 25–27, 28, 29 dirujuk.
  - sumber: [database peraturan BPK (cari nomornya)](https://peraturan.bpk.go.id/)

- [ ] **PMK 112/2022** — NPWP bagi WP OP, badan, dan instansi pemerintah (NIK sebagai NPWP), diubah PMK 136/2023
  - status: diubah · verifikasi: **sumber-sekunder** · terakhir dicek 2026-11 (1 bln lalu; siklus 3 bln) · modul: SPT
  - dipakai di: npwp-utils.js
  - catatan di daftar: Implementasi NPWP 16 digit sejak 1 Juli 2024. Cek apakah sebagian telah diserap PMK 81/2024 (Coretax) sebelum dipakai untuk kasus teknis.
  - sumber: [JDIH Kemenkeu: diubah/dicabut oleh](https://jdih.kemenkeu.go.id/dok/pmk-112-tahun-2022/evaluasi) · [database peraturan BPK (cari nomornya)](https://peraturan.bpk.go.id/)

- [ ] **PMK 18/PMK.03/2021** — Pelaksanaan UU Cipta Kerja bidang PPh, PPN, KUP
  - status: diubah · verifikasi: **sumber-sekunder** · terakhir dicek 2026-10 (2 bln lalu; siklus 3 bln) · modul: SPT
  - dipakai di: knowledge-spt.js
  - catatan di daftar: Sebagian dicabut/diganti PMK 81/2024.
  - sumber: [JDIH Kemenkeu: diubah/dicabut oleh](https://jdih.kemenkeu.go.id/dok/18-pmk-03-2021/evaluasi) · [database peraturan BPK (cari nomornya)](https://peraturan.bpk.go.id/)

- [ ] **PMK 51/2025** — Pemungutan PPh Pasal 22 atas penyerahan barang dan kegiatan di bidang impor atau usaha lain
  - status: berlaku · verifikasi: **sumber-sekunder** · terakhir dicek 2026-11 (1 bln lalu; siklus 3 bln) · modul: SPT
  - dipakai di: script.js
  - catatan di daftar: Berlaku 1 Agustus 2025; menggantikan PMK 34/PMK.010/2017 beserta perubahannya (termasuk PMK 41/PMK.010/2022). Tarif dipakai materi: impor ber-API 2,5%, tanpa API 7,5%, bendahara/BUMN 1,5%, industri ke distributor: semen 0,25%, kertas 0,1%, baja 0,3%, farmasi …
  - sumber: [naskah/sumber di daftar](https://jdih.kemenkeu.go.id/dok/pmk-51-tahun-2025/overview) · [JDIH Kemenkeu: diubah/dicabut oleh](https://jdih.kemenkeu.go.id/dok/pmk-51-tahun-2025/evaluasi) · [database peraturan BPK (cari nomornya)](https://peraturan.bpk.go.id/)

- [ ] **PMK 96/PMK.03/2009** — Pengelompokan harta berwujud bukan bangunan untuk penyusutan
  - status: berlaku · verifikasi: **sumber-sekunder** · terakhir dicek 2026-10 (2 bln lalu; siklus 3 bln) · modul: SPT
  - dipakai di: knowledge-spt.js
  - catatan di daftar: Diperbarui PMK 72/2023 (nomor dari pengetahuan umum).
  - sumber: [JDIH Kemenkeu: diubah/dicabut oleh](https://jdih.kemenkeu.go.id/dok/96-pmk-03-2009/evaluasi) · [database peraturan BPK (cari nomornya)](https://peraturan.bpk.go.id/)

- [ ] **PP 34/2016** — PPh atas penghasilan dari pengalihan hak atas tanah/bangunan dan PPJB (2,5%, 1%, 0%)
  - status: berlaku · verifikasi: **sumber-sekunder** · terakhir dicek 2026-11 (1 bln lalu; siklus 3 bln) · modul: SPT
  - dipakai di: script.js
  - catatan di daftar: Dikonfirmasi lewat pajak.go.id/ortax (Nov 2026). Sewa tanah/bangunan 10% ada di PP 34/2017.
  - sumber: [database peraturan BPK (cari nomornya)](https://peraturan.bpk.go.id/)

- [ ] **PSAK 109** — Instrumen Keuangan (dahulu PSAK 71)
  - status: berlaku · verifikasi: **sumber-sekunder** · terakhir dicek 2026-10 (2 bln lalu; siklus 12 bln) · modul: Accounting
  - dipakai di: knowledge-accounting.js
  - catatan di daftar: Penomoran baru efektif 1 Januari 2024 (dokumen komparasi IAI). Isi paragraf dari pengetahuan umum (IAS).
  - sumber: [naskah/sumber di daftar](https://web.iaiglobal.or.id/assets/files/file_publikasi/Komparasi%20Perubahan%20Penomoran%20PSAK%20ISAK%20SAK%20Indonesia_FINAL.pdf)

- [ ] **PSAK 118** — Penyajian dan Pengungkapan dalam Laporan Keuangan (adopsi IFRS 18), pengganti PSAK 201
  - status: berlaku · verifikasi: **sumber-sekunder** · terakhir dicek 2026-11 (1 bln lalu; siklus 12 bln) · modul: Accounting
  - dipakai di: knowledge-accounting.js
  - catatan di daftar: Disahkan DSAK IAI 28 Mei 2025; efektif 1 Januari 2027. Untuk periode 2026 PSAK 201 masih berlaku. Struktur laba rugi baru (kategori operasi/investasi/pendanaan, ukuran kinerja yang ditetapkan manajemen).
  - sumber: _cari manual di jdih.kemenkeu.go.id / peraturan.bpk.go.id_

- [ ] **PSAK 207** — Laporan Arus Kas (dahulu PSAK 2)
  - status: berlaku · verifikasi: **sumber-sekunder** · terakhir dicek 2026-10 (2 bln lalu; siklus 12 bln) · modul: Accounting
  - dipakai di: knowledge-accounting.js
  - catatan di daftar: Penomoran baru efektif 1 Januari 2024 (dokumen komparasi IAI). Isi paragraf dari pengetahuan umum (IAS).
  - sumber: [naskah/sumber di daftar](https://web.iaiglobal.or.id/assets/files/file_publikasi/Komparasi%20Perubahan%20Penomoran%20PSAK%20ISAK%20SAK%20Indonesia_FINAL.pdf)

- [ ] **SE-02/PJ/2024** — Petunjuk teknis pemotongan PPh 21 metode TER
  - status: berlaku · verifikasi: **sumber-sekunder** · terakhir dicek 2026-10 (2 bln lalu; siklus 3 bln) · modul: SPT
  - dipakai di: knowledge-spt.js
  - sumber: [database peraturan BPK (cari nomornya)](https://peraturan.bpk.go.id/)

- [ ] **SE-22/PJ.24/1990** — Pembulatan jumlah pajak ke bawah dalam rupiah penuh (PPh 21)
  - status: berlaku · verifikasi: **sumber-sekunder** · terakhir dicek 2026-10 (2 bln lalu; siklus 3 bln) · modul: Excel
  - dipakai di: knowledge-excel.js
  - catatan di daftar: Dasar ROUNDDOWN pada latihan Penggajian; diverifikasi lewat ringkasan DJP/DDTC, bukan naskah SE. Catatan: mesin SPT (tax-engine.js hitungTER) memakai Math.round — selisih Rp1 pada kasus pecahan tepat .5 (±1,6% nilai uji); belum diselaraskan karena aturan pemb…
  - sumber: [database peraturan BPK (cari nomornya)](https://peraturan.bpk.go.id/)

## Dipantau (belum dirujuk materi) — 2 regulasi

Ada di daftar agar perubahan aturannya terpantau. Tinjau hanya bila materi mulai memakainya.

- [ ] **PMK 37/2025** — Penunjukan marketplace (PMSE) sebagai pemungut PPh Pasal 22 0,5%
  - status: berlaku · verifikasi: **sumber-sekunder** · terakhir dicek 2026-11 (1 bln lalu; siklus 3 bln) · modul: SPT
  - catatan di daftar: Diundangkan 14 Juli 2025. Pedagang OP beromzet sampai Rp500 juta/tahun dikecualikan dengan surat pernyataan. Jadwal pemungutan operasional oleh marketplace bergeser sepanjang 2026 (pemberitaan Juli 2026 menyebut 1 Juli/1 Agustus, lalu ada kabar penundaan): be…
  - sumber: [JDIH Kemenkeu: diubah/dicabut oleh](https://jdih.kemenkeu.go.id/dok/pmk-37-tahun-2025/evaluasi) · [database peraturan BPK (cari nomornya)](https://peraturan.bpk.go.id/)

- [ ] **PMK 11/2025** — Ketentuan nilai lain sebagai DPP dan besaran tertentu PPN (omnibus pelengkap PMK 131/2024)
  - status: berlaku · verifikasi: **sumber-sekunder** · terakhir dicek 2026-11 (1 bln lalu; siklus 3 bln) · modul: SPT
  - catatan di daftar: Diubah PMK 53/2025. Mengatur DPP nilai lain/besaran tertentu untuk transaksi khusus (pulsa, film, LPG, emas perhiasan, dll.); PMK 131/2024 tetap berlaku untuk BKP/JKP umum dan barang mewah.
  - sumber: [JDIH Kemenkeu: diubah/dicabut oleh](https://jdih.kemenkeu.go.id/dok/pmk-11-tahun-2025/evaluasi) · [database peraturan BPK (cari nomornya)](https://peraturan.bpk.go.id/)

## Hal yang tidak bisa diputuskan oleh skrip ini

- Apakah tafsir materi atas sebuah pasal benar. Itu penilaian profesional.
- Apakah aturan yang tercatat "berlaku" memang masih berlaku hari ini. Cek halaman evaluasi JDIH dan pengumuman DJP terbaru.
- Apakah angka contoh hitung di pembahasan sesuai naskah. Tes angka hanya membuktikan mesin hitung konsisten dengan angka yang tertulis, bukan bahwa angka itu benar menurut hukum.
