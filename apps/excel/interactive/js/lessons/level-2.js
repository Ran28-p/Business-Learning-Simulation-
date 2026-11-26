/* lessons/level-2.js — pelajaran Level 2. Didaftarkan ke VBALessons lewat register(). Lihat docs/PANDUAN-PELAJARAN-VBA.md. */
(function (g) {
  'use strict';
  const { pick, between, total, randRows, tiered, withTotals, sheetData, sizeOf, dataRows, cellsFor, komisiOf, zonaOf, rgb, pph, fixedRng, CANON5, CANON7, HEAD, PRODUCTS, REGIONS } = g.VBALessons.helpers;

  g.VBALessons.register([
    {
      id: 'for-total', level: 2, title: 'Mengulang proses dengan For', topic: 'For … Next', minutes: 10,
      learn: [
        ['p', 'Perulangan For menjalankan blok kode berulang kali sambil menaikkan penghitung. Dengan Cells(baris, kolom), satu prosedur dapat memproses banyak baris sekaligus.'],
        ['code', 'Sub NomorUrut()\n    Dim i As Long\n    For i = 2 To 6\n        Cells(i, 8).Value = i - 1\n    Next i\nEnd Sub', 'NomorUrut', 'Memberi nomor 1–5 pada kolom H'],
        ['p', 'Pada contoh, i bernilai 2, lalu 3, … sampai 6. Setiap putaran mengisi satu sel. Tambahkan Step untuk melompat: For i = 2 To 10 Step 2.'],
        ['tip', 'Gunakan tombol "Langkah demi langkah" di editor untuk melihat nilai i berubah pada setiap putaran.'],
      ],
      task: 'Buat HitungSemuaTotal dengan perulangan For untuk baris 2 sampai 6: isi kolom E dengan Jumlah (C) × Harga Satuan (D).',
      entry: 'HitungSemuaTotal', starter: 'Option Explicit\n\nSub HitungSemuaTotal()\n    Dim baris As Long\n    \n    \nEnd Sub',
      hints: ['Mulai dengan For baris = 2 To 6 dan tutup dengan Next baris.', 'Di dalam perulangan, tulis ke Cells(baris, 5) dari Cells(baris, 3) dan Cells(baris, 4).', 'Cells(baris, 5).Value = Cells(baris, 3).Value * Cells(baris, 4).Value'],
      solution: 'Option Explicit\n\nSub HitungSemuaTotal()\n    Dim baris As Long\n    For baris = 2 To 6\n        Cells(baris, 5).Value = Cells(baris, 3).Value * Cells(baris, 4).Value\n    Next baris\nEnd Sub',
      uses: [{ label: 'Memakai perulangan For', re: /\bfor\b[^\n]*\bto\b/i }],
      alts: ['Option Explicit\n\nSub HitungSemuaTotal()\n    Dim baris As Long\n    For baris = 2 To 6\n        Range("E" & baris).Value = Range("C" & baris).Value * Range("D" & baris).Value\n    Next baris\nEnd Sub'],
      misconceptions: [{ id: 'mulai-baris-1', re: /for\s+\w+\s*=\s*1\s+to/i, text: 'Baris 1 adalah judul kolom. Mulai perulangan dari baris 2.' }],
      wrongs: [{ code: 'Option Explicit\n\nSub HitungSemuaTotal()\n    Dim baris As Long\n    For baris = 1 To 6\n        Cells(baris, 5).Value = Cells(baris, 3).Value * Cells(baris, 4).Value\n    Next baris\nEnd Sub', tip: 'mulai-baris-1' }],
      quiz: { q: 'Berapa kali isi For i = 1 To 10 Step 3 dijalankan?', options: ['10', '3', '4', '9'], answer: 2, why: 'i = 1, 4, 7, 10 → 4 kali.' },
      data: (rng, vis) => sheetData(vis ? CANON5 : randRows(rng, 5)),
      expect: (spec) => ({ cells: cellsFor(spec, (r, i) => ({ [`Data!E${i + 2}`]: total(r) })) }),
    },
    {
      id: 'baris-akhir', level: 2, title: 'Data yang jumlahnya berubah-ubah', topic: 'End(xlUp)', minutes: 10,
      learn: [
        ['p', 'Data nyata jarang tepat 5 baris. Jangan menulis angka batas secara kaku. Cari baris terakhir yang terisi lewat Cells(Rows.Count, 1).End(xlUp).Row — setara menekan Ctrl+↑ dari dasar lembar kerja di kolom A.'],
        ['code', 'Sub TampilkanBarisAkhir()\n    Dim akhir As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    MsgBox "Data terakhir ada di baris " & akhir\nEnd Sub', 'TampilkanBarisAkhir', 'Dipakai hampir di setiap makro laporan'],
        ['p', 'Setelah tahu baris terakhir, gunakan sebagai batas perulangan: For baris = 2 To akhir. Makro Anda otomatis menyesuaikan saat data bertambah atau berkurang.'],
        ['warn', 'Pastikan kolom yang dipakai untuk menghitung baris terakhir tidak punya sel kosong di tengah data.'],
      ],
      task: 'Buat HitungSemuaDinamis: cari baris terakhir di kolom A, lalu isi Total (E) = Jumlah × Harga Satuan untuk semua baris data. Kode diuji dengan jumlah baris yang berbeda-beda.',
      entry: 'HitungSemuaDinamis', starter: 'Option Explicit\n\nSub HitungSemuaDinamis()\n    Dim baris As Long, akhir As Long\n    \n    \nEnd Sub',
      hints: ['Simpan hasil Cells(Rows.Count, 1).End(xlUp).Row ke variabel akhir.', 'Perulangan: For baris = 2 To akhir.', 'akhir = Cells(Rows.Count, 1).End(xlUp).Row → For baris = 2 To akhir → Cells(baris, 5).Value = Cells(baris, 3).Value * Cells(baris, 4).Value → Next baris'],
      solution: 'Option Explicit\n\nSub HitungSemuaDinamis()\n    Dim baris As Long, akhir As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For baris = 2 To akhir\n        Cells(baris, 5).Value = Cells(baris, 3).Value * Cells(baris, 4).Value\n    Next baris\nEnd Sub',
      alts: ['Option Explicit\n\nSub HitungSemuaDinamis()\n    Dim baris As Long, akhir As Long\n    akhir = ActiveSheet.UsedRange.Rows.Count\n    For baris = 2 To akhir\n        Cells(baris, 5).Value = Cells(baris, 3).Value * Cells(baris, 4).Value\n    Next baris\nEnd Sub'],
      misconceptions: [{ id: 'batas-kaku', re: /akhir\s*=\s*\d+/i, text: 'Batas baris ditulis kaku. Hitung otomatis dengan Cells(Rows.Count, 1).End(xlUp).Row.' }],
      wrongs: [{ code: 'Option Explicit\n\nSub HitungSemuaDinamis()\n    Dim baris As Long, akhir As Long\n    akhir = 8\n    For baris = 2 To akhir\n        Cells(baris, 5).Value = Cells(baris, 3).Value * Cells(baris, 4).Value\n    Next baris\nEnd Sub', tip: 'batas-kaku' }],
      quiz: { q: 'Mengapa baris terakhir dicari lewat Rows.Count, bukan ditulis langsung?', options: ['Agar makro lebih cepat', 'Agar makro tetap benar saat jumlah data berubah', 'Karena Excel mewajibkannya', 'Agar kolom A terkunci'], answer: 1, why: 'Batas yang dihitung otomatis membuat makro tidak perlu diedit setiap data bertambah.' },
      data: (rng, vis) => sheetData(vis ? CANON7 : randRows(rng, between(rng, 3, 9))),
      expect: (spec) => ({ cells: cellsFor(spec, (r, i) => ({ [`Data!E${i + 2}`]: total(r) })) }),
    },
    {
      id: 'akumulasi', level: 2, title: 'Menjumlahkan dengan variabel penampung', topic: 'Akumulator', minutes: 10,
      learn: [
        ['p', 'Pola akumulator: siapkan variabel penampung bernilai 0, lalu tambahkan nilai setiap baris di dalam perulangan: jumlah = jumlah + Cells(baris, 5).Value. Setelah loop, variabel itu berisi total seluruh baris.'],
        ['code', 'Sub JumlahkanTotal()\n    Dim baris As Long, akhir As Long, jumlah As Double\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For baris = 2 To akhir\n        jumlah = jumlah + Cells(baris, 5).Value\n    Next baris\n    MsgBox "Jumlah: " & jumlah\nEnd Sub', 'JumlahkanTotal', 'Variabel numerik otomatis mulai dari 0'],
        ['tip', 'Variabel Long/Double yang baru dideklarasikan otomatis bernilai 0, jadi tidak perlu jumlah = 0 — tetapi menuliskannya membuat maksud kode lebih jelas.'],
      ],
      task: 'Kolom E sudah terisi total. Buat RekapPenjualan: jumlahkan seluruh kolom E, tulis hasilnya di kolom E tepat di bawah baris data terakhir, lalu tampilkan pesan: Total penjualan: <angka> (angka tanpa titik pemisah, mis. 1595000).',
      entry: 'RekapPenjualan', starter: 'Option Explicit\n\nSub RekapPenjualan()\n    Dim baris As Long, akhir As Long, jumlah As Double\n    \n    \nEnd Sub',
      hints: ['Cari baris terakhir, lalu loop dari 2 sampai akhir sambil menambah variabel jumlah.', 'Setelah loop: Cells(akhir + 1, 5).Value = jumlah dan MsgBox "Total penjualan: " & jumlah.', 'jumlah = jumlah + Cells(baris, 5).Value di dalam For; setelah Next tulis hasilnya.'],
      solution: 'Option Explicit\n\nSub RekapPenjualan()\n    Dim baris As Long, akhir As Long, jumlah As Double\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For baris = 2 To akhir\n        jumlah = jumlah + Cells(baris, 5).Value\n    Next baris\n    Cells(akhir + 1, 5).Value = jumlah\n    MsgBox "Total penjualan: " & jumlah\nEnd Sub',
      alts: ['Option Explicit\n\nSub RekapPenjualan()\n    Dim akhir As Long, jumlah As Double\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    jumlah = Application.WorksheetFunction.Sum(Range("E2:E" & akhir))\n    Cells(akhir + 1, 5).Value = jumlah\n    MsgBox "Total penjualan: " & jumlah\nEnd Sub'],
      misconceptions: [{ id: 'menimpa', re: /jumlah\s*=\s*cells\s*\(/i, text: 'jumlah = Cells(…) menimpa nilai sebelumnya. Untuk menjumlahkan gunakan jumlah = jumlah + Cells(…).' }],
      wrongs: [{ code: 'Option Explicit\n\nSub RekapPenjualan()\n    Dim baris As Long, akhir As Long, jumlah As Double\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For baris = 2 To akhir\n        jumlah = Cells(baris, 5).Value\n    Next baris\n    Cells(akhir + 1, 5).Value = jumlah\n    MsgBox "Total penjualan: " & jumlah\nEnd Sub', tip: 'menimpa' }],
      quiz: { q: 'Setelah Dim s As Double, berapa nilai s sebelum diisi?', options: ['Empty', '0', 'Error', '1'], answer: 1, why: 'Variabel numerik yang baru dideklarasikan bernilai 0.' },
      data: (rng, vis) => sheetData(withTotals(vis ? CANON7 : randRows(rng, between(rng, 3, 9)))),
      expect: (spec) => { const rows = dataRows(spec); const sum = rows.reduce((s, r) => s + r[4], 0); return { cells: { [`Data!E${rows.length + 2}`]: sum }, messages: [`Total penjualan: ${sum}`] }; },
    },
    {
      id: 'do-while', level: 2, title: 'Mengulang sampai kondisi terpenuhi', topic: 'Do While / Do Until', minutes: 10,
      learn: [
        ['p', 'Do While mengulang selama kondisi benar; Do Until mengulang sampai kondisi menjadi benar. Berguna ketika jumlah putaran tidak diketahui di awal, misalnya memproses sampai bertemu sel kosong.'],
        ['code', 'Sub HitungBarisData()\n    Dim baris As Long\n    baris = 2\n    Do While Cells(baris, 1).Value <> ""\n        baris = baris + 1\n    Loop\n    MsgBox "Ada " & (baris - 2) & " baris data"\nEnd Sub', 'HitungBarisData', 'Berhenti saat bertemu sel kosong'],
        ['warn', 'Jangan lupa menaikkan penghitung di dalam loop (baris = baris + 1). Tanpa itu loop tidak pernah berhenti — simulator akan menghentikannya dan memberi tahu Anda.'],
      ],
      task: 'Buat HitungSampaiKosong: dengan Do While, mulai dari baris 2 dan proses selama kolom A tidak kosong. Isi Total (E) = Jumlah × Harga Satuan, lalu tampilkan pesan: Diproses: <n> baris',
      entry: 'HitungSampaiKosong', starter: 'Option Explicit\n\nSub HitungSampaiKosong()\n    Dim baris As Long\n    baris = 2\n    \nEnd Sub',
      hints: ['Kondisi loop: Cells(baris, 1).Value <> "" (tidak sama dengan teks kosong).', 'Di dalam loop: hitung total, lalu baris = baris + 1. Setelah Loop, jumlah baris yang diproses = baris - 2.', 'Do While Cells(baris, 1).Value <> "" → isi E → baris = baris + 1 → Loop → MsgBox "Diproses: " & (baris - 2) & " baris"'],
      solution: 'Option Explicit\n\nSub HitungSampaiKosong()\n    Dim baris As Long\n    baris = 2\n    Do While Cells(baris, 1).Value <> ""\n        Cells(baris, 5).Value = Cells(baris, 3).Value * Cells(baris, 4).Value\n        baris = baris + 1\n    Loop\n    MsgBox "Diproses: " & (baris - 2) & " baris"\nEnd Sub',
      uses: [{ label: 'Memakai Do While / Do Until', re: /\bdo\s+(while|until)\b/i }],
      alts: ['Option Explicit\n\nSub HitungSampaiKosong()\n    Dim baris As Long\n    baris = 2\n    Do Until Cells(baris, 1).Value = ""\n        Cells(baris, 5).Value = Cells(baris, 3).Value * Cells(baris, 4).Value\n        baris = baris + 1\n    Loop\n    MsgBox "Diproses: " & (baris - 2) & " baris"\nEnd Sub'],
      misconceptions: [{ id: 'lupa-naik', re: /baris\s*=\s*baris\s*\+\s*1/i, missing: true, text: 'Penghitung harus dinaikkan di dalam loop (baris = baris + 1). Tanpa itu loop tidak pernah berhenti.' }],
      wrongs: [{ code: 'Option Explicit\n\nSub HitungSampaiKosong()\n    Dim baris As Long\n    baris = 2\n    Do While Cells(baris, 1).Value <> ""\n        Cells(baris, 5).Value = Cells(baris, 3).Value * Cells(baris, 4).Value\n    Loop\n    MsgBox "Diproses: " & (baris - 2) & " baris"\nEnd Sub', tip: 'lupa-naik' }],
      quiz: { q: 'Do Until x > 5 berjalan sampai…', options: ['x lebih besar dari 5', 'x kurang dari 5', 'x sama dengan 5', 'selamanya'], answer: 0, why: 'Until berhenti begitu kondisi menjadi benar.' },
      data: (rng, vis) => sheetData(vis ? CANON7.slice(0, 6) : randRows(rng, between(rng, 3, 9))),
      expect: (spec) => ({ cells: cellsFor(spec, (r, i) => ({ [`Data!E${i + 2}`]: total(r) })), messages: [`Diproses: ${sizeOf(spec)} baris`] }),
    },
  ]);
})(typeof globalThis !== 'undefined' ? globalThis : this);
