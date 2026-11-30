# Panduan Pelajaran VBA Interaktif

Dokumen untuk penulis konten (dan pengembang) modul **Belajar VBA Interaktif** (`apps/excel/interactive/`).
Kurikulum saat ini: 7 level + Level 8 dinamis (paket pengajar), 46 pelajaran bawaan.

## 1. Cara kerja singkat
- **Simulator** (`js/vba-interpreter.js`, `js/vba-sheet.js`): penerjemah subset VBA tanpa `eval`; buku kerja mini + mesin rumus. Gaya regional **Indonesia** (desimal koma, tanggal dd/mm/yyyy, nama bulan Indonesia).
- **Penilai** (`js/vba-grader.js`): menjalankan kode pelajar pada data contoh **dan 3 data uji tersembunyi** (acak berbenih), lalu membandingkan sel, pesan MsgBox, format, rumus, dan "konsep yang diminta". Sel yang berubah tanpa diminta juga dilaporkan.
- **Kurikulum** (`js/vba-lessons.js` + `js/lessons/level-N.js` + `js/lessons/latihan-ragam.js`): data pelajaran. Id pelajaran **permanen** (dipakai progres pelajar).
- **UI**: `app.js` (inti), `app-editor.js` (CodeMirror 6 / cadangan textarea), `app-debug.js` (debugger), `app-extras.js` (penempatan, ulangan, paket, ekspor).
- **Logika murni teruji di Node**: `vba-progress.js`, `vba-placement.js`, `vba-packs.js`.

## 2. Skema satu pelajaran
```js
{
  id: 'rekap-ppn',             // slug permanen: huruf kecil, angka, strip
  level: 7, kind: 'code',      // kind: code | debug | refactor | predict | parsons
  title, topic, minutes, caseStudy: true,
  learn: [['p', 'teks'], ['code', 'kode contoh', 'NamaSub', 'keterangan'], ['tip', '..'], ['warn', '..'], ['list', ['..']]],
  task: 'perintah untuk pelajar',
  entry: 'NamaProsedurYangDinilai',
  starter: 'kerangka awal', hints: [h1, h2, h3],          // tepat 3 petunjuk
  solution: 'solusi referensi',
  alts: ['solusi alternatif yang HARUS lulus'],            // wajib ≥ 1 (kecuali pelajaran fn)
  uses: [{ label, re }], forbid: [{ label, re }],          // konsep wajib / terlarang (regex dijalankan pada kode tanpa komentar & isi string)
  misconceptions: [{ id, re, text, missing? }],            // umpan balik khusus bila gagal; missing:true = tampil bila pola TIDAK ada
  wrongs: [{ code, tip: 'id-misconception' }],             // contoh salah: HARUS gagal dan memicu tip tersebut
  regulasi: { status, sumber?, terakhirDicek?, peninjau?, catatan? },
  quiz: { q, options, answer, why },
  data: (rng, vis) => ({ sheets: { Data: [[...]] }, active, inputs? }),  // vis=true → data contoh deterministik
  expect: (spec) => ({ cells: {'Data!E2': 5}, messages: [...], fmt?, formulas?, free?, groups? }),
  fn: { cases: [[args, hasil]] },                          // pelajaran Function: dinilai lewat pemanggilan langsung
}
```
Catatan penting:
- `data(rng, false)` harus menghasilkan **variasi** (jumlah baris, nilai, kasus batas) agar jawaban yang menyalin angka gagal.
- Tulis solusi tanpa bergantung pada urutan lembar kerja yang kebetulan; letakkan lembar hasil **terakhir** bila solusi salah bisa lolos karena urutan.
- Regex `uses/forbid/misconceptions` dijalankan pada kode **tanpa komentar dan isi string** (string menjadi `""`). Jangan mencari teks di dalam string.

### Jenis pelajaran
| kind | Perilaku |
|---|---|
| `code` | Tulis kode dari kerangka awal. |
| `debug` | `starter` adalah kode yang **bisa dibaca** tetapi salah logika. Tambahkan `wrongs` berisi `starter` itu sendiri + `misconceptions` yang menjelaskan bug. |
| `refactor` | `starter` sudah benar hasilnya tetapi belum memenuhi `uses`/`forbid` (mis. wajib Select Case, dilarang ElseIf). |
| `predict` | Pelajar menebak keluaran lewat `quiz`; `predict.output` harus sama persis dengan keluaran sebenarnya **dan** `quiz.options[answer]` (dicek otomatis). |
| `parsons` | `parsons.lines: [{ t, d? }]` dalam urutan benar (`d:true` = pengecoh). `solution` = baris non-pengecoh digabung `\n`. Susunan awal diacak berbenih dari id. |

## 3. Aturan konten regulasi
- Tarif, batas, dan alur perhitungan peraturan hanya boleh berupa **parameter latihan** dan ditandai `regulasi`:
  - `bukan-regulasi`: tidak menyangkut peraturan (anuitas, FIFO, dst.).
  - `ilustrasi`: angka fiktif untuk latihan.
  - `belum-ditinjau`: memuat rumusan peraturan (wajib `sumber`), belum ditinjau ahli; UI menampilkan "Latihan — bukan acuan peraturan".
  - `ditinjau`: **wajib** `peninjau` dan `terakhirDicek` (dijaga guard). Jangan mengubah ke status ini tanpa peninjauan nyata.
- Jangan menulis tarif dari ingatan: rujuk sumber resmi, lalu catat di `sumber`.

## 4. Pemeriksaan otomatis
```bash
node scripts/check-vba-lessons.mjs            # kualitas semua pelajaran + ratchet id + integritas vendor CodeMirror
node scripts/check-vba-lessons.mjs --update   # kunci baseline setelah MENAMBAH pelajaran
node apps/excel/tests/test-vba-engine.mjs     # mesin: sintaks, tipe, tanggal, larik, galat, Dictionary, fuzz
node apps/excel/tests/test-vba-course.mjs     # kursus + penilai
node apps/excel/tests/test-vba-modules.mjs    # progres, ulangan, penempatan, paket pengajar
node apps/excel/tests/test-vba-conformance.mjs# bandingkan dengan Excel asli bila golden tersedia
```
Pemeriksaan kualitas memastikan, untuk tiap pelajaran: solusi lulus; kerangka awal tidak lulus; semua `alts` lulus; semua `wrongs` gagal dan memicu umpan balik yang dijanjikan; contoh materi berjalan; data contoh deterministik; id unik; kuis valid; metadata `regulasi` valid.

## 5. Format paket pengajar (`.json`)
```json
{ "format": "bls-vba-pack", "version": 1, "id": "kelas-a", "title": "Kelas A", "author": "Bu Rina",
  "lessons": [{ "id": "nilai-akhir", "title": "Nilai akhir", "task": "…", "entry": "HitungAkhir",
    "starter": "Sub HitungAkhir()\n\nEnd Sub", "solution": "…", "hints": ["…"],
    "requires": ["For"],
    "cases": [{ "sheets": { "Nilai": [["Nama","UTS","UAS","Akhir"],["Ani",80,90,null]] }, "active": "Nilai",
                "expect": { "cells": { "Nilai!D2": 86 }, "messages": ["Selesai"] } }] }] }
```
- `cases[0]` = data contoh; sisanya dipilih acak sebagai data uji tersembunyi.
- `requires` hanya boleh: `For, Do, If, SelectCase, Function, With, WorksheetFunction, Dictionary, Const, ErrorHandler` (daftar putih; pola regex dari berkas **tidak** diterima).
- Beberapa lembar kerja: tambahkan lembar lain pada `sheets`. Sel tanggal: `{ "date": "2026-05-17" }`.
- Cara termudah membuat paket: tombol **Paket pengajar → Buat paket** (hasil harapan dihitung otomatis dari kode solusi). Batas: 40 pelajaran, 8 skenario, 200 baris × 30 kolom per lembar, 400 KB.

## 6. Penyimpanan di perangkat
| Kunci localStorage | Isi |
|---|---|
| `bls.excel.vba.v1` | Progres (v2): skor, percobaan, petunjuk, draf kode, jadwal ulangan, hasil tes penempatan, nama rekap. |
| `bls.excel.vba.packs.v1` | Paket pengajar yang diimpor. |

Keduanya **hanya lokal** (tidak disinkronkan ke cloud). Pemindahan antarperangkat: tombol Ekspor/Impor progres. Rekap kelas: tombol "Rekap kelas (CSV)" (diunduh, tidak dikirim).

## 7. Keputusan teknis yang tercatat
- Editor: **CodeMirror 6** divendor (`vendor/codemirror/`, hash dijaga guard). Bila gagal dimuat, jatuh ke `<textarea>` dengan antarmuka sama.
- Pemisah angka: **gaya Indonesia** secara tunggal (tanpa sakelar). `CDbl("10.5")` diterima longgar sebagai 10,5; `"1.234"` dibaca 1234.
- Kinerja: kasus terburuk terukur ±60 ms di Node untuk 300.000 langkah (batas langkah) dan ±95 ms untuk 50.000 penulisan sel; ditambah pagar waktu 1,5 detik. **Web Worker tidak dipakai**; tinjau ulang bila ada laporan UI membeku di perangkat lambat.
- Perilaku yang **belum dipastikan terhadap Excel asli** ditandai `unverified` di `apps/excel/tests/vba-conformance-cases.mjs` (37 kasus, mis. `IsNumeric(Empty)`, `Round(2.675, 2)`, `CStr(1E15)`, format tanggal). Prosedur: `apps/excel/tests/golden/README.md`.
