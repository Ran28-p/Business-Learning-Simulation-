/* lessons/level-4.js — pelajaran Level 4. Didaftarkan ke VBALessons lewat register(). Lihat docs/PANDUAN-PELAJARAN-VBA.md. */
(function (g) {
  'use strict';
  const { pick, between, total, randRows, tiered, withTotals, sheetData, sizeOf, dataRows, cellsFor, komisiOf, zonaOf, rgb, pph, fixedRng, CANON5, CANON7, HEAD, PRODUCTS, REGIONS } = g.VBALessons.helpers;

  g.VBALessons.register([
    {
      id: 'function-dasar', level: 4, title: 'Membuat fungsi sendiri', topic: 'Function', minutes: 12,
      learn: [
        ['p', 'Function seperti Sub tetapi mengembalikan nilai. Nilai kembalian ditentukan dengan menugaskan hasil ke nama fungsi itu sendiri. Fungsi menerima parameter, dan tipe kembaliannya ditulis setelah As di akhir baris.'],
        ['code', 'Function Kuadrat(x As Double) As Double\n    Kuadrat = x * x\nEnd Function\n\nSub CobaKuadrat()\n    MsgBox "7 kuadrat = " & Kuadrat(7)\nEnd Sub', 'CobaKuadrat', 'Fungsi dipanggil dari Sub'],
        ['p', 'Fungsi VBA Round memakai pembulatan bankir: angka tepat setengah dibulatkan ke genap terdekat. Round(12,5) = 12, Round(13,5) = 14. Berbeda dengan fungsi lembar kerja ROUND di Excel (12,5 → 13).'],
        ['tip', 'Ingin membulatkan seperti di sel Excel? Pakai Application.WorksheetFunction.Round(angka, 0).'],
      ],
      task: 'Buat Function HitungPajak(dpp As Double, tarif As Double) As Double yang mengembalikan dpp × tarif, dibulatkan ke rupiah dengan Round(…, 0). Contoh: HitungPajak(1000000, 0.11) = 110000.',
      entry: 'HitungPajak', starter: 'Option Explicit\n\nFunction HitungPajak(dpp As Double, tarif As Double) As Double\n    \nEnd Function',
      hints: ['Hasil fungsi ditentukan dengan HitungPajak = …', 'Ekspresi yang dibulatkan: Round(dpp * tarif, 0).', 'HitungPajak = Round(dpp * tarif, 0)'],
      solution: 'Option Explicit\n\nFunction HitungPajak(dpp As Double, tarif As Double) As Double\n    HitungPajak = Round(dpp * tarif, 0)\nEnd Function',
      alts: ['Option Explicit\n\nFunction HitungPajak(dpp As Double, tarif As Double) As Double\n    Dim hasil As Double\n    hasil = tarif * dpp\n    HitungPajak = Round(hasil, 0)\nEnd Function'],
      misconceptions: [{ id: 'tanpa-round', re: /round\s*\(/i, missing: true, text: 'Hasil harus dibulatkan ke rupiah: Round(dpp * tarif, 0).' }, { id: 'round-excel', re: /worksheetfunction\.round/i, text: 'Soal meminta Round bawaan VBA (pembulatan bankir), bukan WorksheetFunction.Round yang membulatkan 12,5 menjadi 13.' }],
      wrongs: [{ code: 'Option Explicit\n\nFunction HitungPajak(dpp As Double, tarif As Double) As Double\n    HitungPajak = dpp * tarif\nEnd Function', tip: 'tanpa-round' }, { code: 'Option Explicit\n\nFunction HitungPajak(dpp As Double, tarif As Double) As Double\n    HitungPajak = Application.WorksheetFunction.Round(dpp * tarif, 0)\nEnd Function', tip: 'round-excel' }],
      quiz: { q: 'Round(2,5) pada VBA menghasilkan…', options: ['3', '2', '2,5', 'Error'], answer: 1, why: 'Pembulatan bankir: 2,5 → 2 (genap terdekat). Beda dengan ROUND lembar kerja Excel yang menghasilkan 3.' },
      data: () => sheetData(CANON5),
      fn: { cases: [[[1000000, 0.11], 110000], [[250000, 0.1], 25000], [[0, 0.11], 0], [[125, 0.1], 12], [[135, 0.1], 14], [[145, 0.1], 14], [[99999, 0.12], 12000]] },
      expect: () => ({ cells: {} }),
    },
    {
      id: 'function-pakai', level: 4, title: 'Memakai fungsi di dalam Sub', topic: 'Memanggil Function', minutes: 10,
      learn: [
        ['p', 'Memisahkan logika ke dalam Function membuat kode mudah dipakai ulang dan diuji. Sub cukup memanggil fungsi di sisi kanan tanda =.'],
        ['code', 'Function Diskon(harga As Double) As Double\n    Diskon = harga * 0.9\nEnd Function\n\nSub PakaiDiskon()\n    Cells(2, 8).Value = Diskon(Cells(2, 4).Value)\nEnd Sub', 'PakaiDiskon', 'Hasil Function ditulis ke sel'],
        ['tip', 'Parameter biasa dikirim ByRef (bisa diubah di dalam fungsi). Tulis ByVal bila nilai asli tidak boleh berubah.'],
      ],
      task: 'Fungsi KomisiPenjualan sudah tersedia di kode awal (jangan diubah). Lengkapi Sub IsiKomisi: untuk setiap baris data, panggil fungsi itu dengan total dari kolom E, lalu tulis hasilnya ke kolom G.',
      entry: 'IsiKomisi',
      starter: 'Option Explicit\n\nFunction KomisiPenjualan(total As Double) As Double\n    If total >= 1000000 Then\n        KomisiPenjualan = total * 0.05\n    ElseIf total >= 500000 Then\n        KomisiPenjualan = total * 0.02\n    Else\n        KomisiPenjualan = 0\n    End If\nEnd Function\n\nSub IsiKomisi()\n    Dim baris As Long, akhir As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    \nEnd Sub',
      hints: ['Gunakan For baris = 2 To akhir di dalam Sub IsiKomisi.', 'Di dalam loop: Cells(baris, 7).Value = KomisiPenjualan( … ).', 'Cells(baris, 7).Value = KomisiPenjualan(Cells(baris, 5).Value)'],
      solution: 'Option Explicit\n\nFunction KomisiPenjualan(total As Double) As Double\n    If total >= 1000000 Then\n        KomisiPenjualan = total * 0.05\n    ElseIf total >= 500000 Then\n        KomisiPenjualan = total * 0.02\n    Else\n        KomisiPenjualan = 0\n    End If\nEnd Function\n\nSub IsiKomisi()\n    Dim baris As Long, akhir As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For baris = 2 To akhir\n        Cells(baris, 7).Value = KomisiPenjualan(Cells(baris, 5).Value)\n    Next baris\nEnd Sub',
      uses: [{ label: 'Memanggil KomisiPenjualan', re: /komisipenjualan\s*\(\s*cells|komisipenjualan\s*\(\s*\w/i }],
      alts: ['Option Explicit\n\nFunction KomisiPenjualan(total As Double) As Double\n    If total >= 1000000 Then\n        KomisiPenjualan = total * 0.05\n    ElseIf total >= 500000 Then\n        KomisiPenjualan = total * 0.02\n    Else\n        KomisiPenjualan = 0\n    End If\nEnd Function\n\nSub IsiKomisi()\n    Dim baris As Long, akhir As Long, k As Double\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For baris = 2 To akhir\n        k = KomisiPenjualan(Cells(baris, 5).Value)\n        Cells(baris, 7).Value = k\n    Next baris\nEnd Sub'],
      misconceptions: [{ id: 'kolom-salah', re: /komisipenjualan\s*\(\s*cells\s*\(\s*baris\s*,\s*3/i, text: 'Komisi dihitung dari Total (kolom E = 5), bukan Jumlah (kolom C = 3).' }],
      wrongs: [{ code: 'Option Explicit\n\nFunction KomisiPenjualan(total As Double) As Double\n    If total >= 1000000 Then\n        KomisiPenjualan = total * 0.05\n    ElseIf total >= 500000 Then\n        KomisiPenjualan = total * 0.02\n    Else\n        KomisiPenjualan = 0\n    End If\nEnd Function\n\nSub IsiKomisi()\n    Dim baris As Long, akhir As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For baris = 2 To akhir\n        Cells(baris, 7).Value = KomisiPenjualan(Cells(baris, 3).Value)\n    Next baris\nEnd Sub', tip: 'kolom-salah' }],
      quiz: { q: 'Mengapa memisahkan logika ke Function?', options: ['Agar kode berjalan lebih cepat', 'Agar bisa dipakai ulang dan diuji sendiri', 'Karena Sub tidak boleh berisi If', 'Agar tidak perlu Dim'], answer: 1, why: 'Fungsi kecil yang fokus lebih mudah dipakai ulang, dibaca, dan dites.' },
      data: (rng, vis) => sheetData(withTotals(vis ? CANON7 : tiered(rng, between(rng, 4, 9)))),
      expect: (spec) => ({ cells: cellsFor(spec, (r, i) => ({ [`Data!G${i + 2}`]: komisiOf(total(r)) })) }),
    },
    {
      id: 'teks', level: 4, title: 'Mengolah teks', topic: 'Left, Mid, UCase, Format', minutes: 12,
      learn: [
        ['p', 'Fungsi teks utama: Len (panjang), Left/Right/Mid (potong), UCase/LCase (huruf besar/kecil), Trim (buang spasi tepi), InStr (cari posisi), Replace (ganti), Format (atur tampilan angka).'],
        ['code', 'Sub ContohTeks()\n    Dim w As String\n    w = Cells(2, 1).Value\n    Cells(2, 8).Value = UCase(Left(w, 3))\n    Cells(3, 8).Value = Len(w)\n    Cells(4, 8).Value = Format(7, "000")\nEnd Sub', 'ContohTeks', 'Tiga fungsi teks'],
        ['tip', 'Format(7, "000") menghasilkan "007" — rapi untuk nomor urut dan kode.'],
      ],
      task: 'Buat BuatKodeWilayah: tulis di kolom G sebuah kode dengan pola TIGA-HURUF-KAPITAL-WILAYAH + "-" + nomor urut tiga digit. Contoh: baris 2 dengan wilayah "Jawa Barat" → JAW-001; baris 3 → JAB-002 (jika wilayahnya Jabodetabek).',
      entry: 'BuatKodeWilayah', starter: 'Option Explicit\n\nSub BuatKodeWilayah()\n    Dim baris As Long, akhir As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    \nEnd Sub',
      hints: ['Tiga huruf pertama: Left(Cells(baris, 1).Value, 3), dijadikan kapital dengan UCase.', 'Nomor urut = baris - 1, dibuat tiga digit dengan Format(baris - 1, "000").', 'Cells(baris, 7).Value = UCase(Left(Cells(baris, 1).Value, 3)) & "-" & Format(baris - 1, "000")'],
      solution: 'Option Explicit\n\nSub BuatKodeWilayah()\n    Dim baris As Long, akhir As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For baris = 2 To akhir\n        Cells(baris, 7).Value = UCase(Left(Cells(baris, 1).Value, 3)) & "-" & Format(baris - 1, "000")\n    Next baris\nEnd Sub',
      alts: ['Option Explicit\n\nSub BuatKodeWilayah()\n    Dim baris As Long, akhir As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For baris = 2 To akhir\n        Cells(baris, 7).Value = UCase(Mid(Cells(baris, 1).Value, 1, 3)) & "-" & Format(baris - 1, "000")\n    Next baris\nEnd Sub'],
      misconceptions: [{ id: 'tanpa-ucase', re: /ucase/i, missing: true, text: 'Tiga huruf harus kapital: bungkus dengan UCase(...).' }],
      wrongs: [{ code: 'Option Explicit\n\nSub BuatKodeWilayah()\n    Dim baris As Long, akhir As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For baris = 2 To akhir\n        Cells(baris, 7).Value = Left(Cells(baris, 1).Value, 3) & "-" & Format(baris - 1, "000")\n    Next baris\nEnd Sub', tip: 'tanpa-ucase' }],
      quiz: { q: 'Mid("PENJUALAN", 4, 3) menghasilkan…', options: ['JUA', 'NJU', 'PEN', 'UAL'], answer: 1, why: 'Mid(teks, mulai, panjang): mulai huruf ke-4 (N), ambil 3 huruf → "NJU".' },
      data: (rng, vis) => sheetData(vis ? CANON7 : randRows(rng, between(rng, 4, 9))),
      expect: (spec) => ({ cells: cellsFor(spec, (r, i) => ({ [`Data!G${i + 2}`]: `${r[0].slice(0, 3).toUpperCase()}-${String(i + 1).padStart(3, '0')}` })) }),
    },
    {
      id: 'larik', level: 4, title: 'Menyimpan banyak nilai dalam larik', topic: 'Array', minutes: 12,
      learn: [
        ['p', 'Larik (array) menyimpan beberapa nilai bertipe sama dalam satu nama. Dim nilai(1 To 5) As Long membuat 5 "kotak" bernomor 1 sampai 5. Akses dengan nilai(2). LBound dan UBound memberi batas bawah dan atas.'],
        ['code', 'Sub ContohLarik()\n    Dim jumlah(1 To 5) As Long\n    Dim i As Long\n    For i = 1 To 5\n        jumlah(i) = Cells(i + 1, 3).Value\n    Next i\n    MsgBox "Elemen ke-3 = " & jumlah(3)\nEnd Sub', 'ContohLarik', 'Salin kolom C ke larik'],
        ['warn', 'Mengakses indeks di luar batas, mis. jumlah(6), menimbulkan error 9: Subscript out of range.'],
      ],
      task: 'Kolom E (baris 2–6) berisi total. Buat LaporanStatistik: salin kelima nilai itu ke larik total(1 To 5), hitung rata-rata dan nilai tertinggi dengan perulangan atas larik, lalu tampilkan: Rata-rata: <angka> | Tertinggi: <angka>',
      entry: 'LaporanStatistik', starter: 'Option Explicit\n\nSub LaporanStatistik()\n    Dim data(1 To 5) As Double\n    Dim i As Long, jumlah As Double, tinggi As Double\n    \n    \nEnd Sub',
      hints: ['Isi dulu larik: For i = 1 To 5 : data(i) = Cells(i + 1, 5).Value : Next i.', 'Loop kedua: tambahkan ke jumlah dan perbarui tinggi bila data(i) > tinggi.', 'MsgBox "Rata-rata: " & (jumlah / 5) & " | Tertinggi: " & tinggi'],
      solution: 'Option Explicit\n\nSub LaporanStatistik()\n    Dim data(1 To 5) As Double\n    Dim i As Long, jumlah As Double, tinggi As Double\n    For i = 1 To 5\n        data(i) = Cells(i + 1, 5).Value\n    Next i\n    For i = LBound(data) To UBound(data)\n        jumlah = jumlah + data(i)\n        If data(i) > tinggi Then tinggi = data(i)\n    Next i\n    MsgBox "Rata-rata: " & (jumlah / 5) & " | Tertinggi: " & tinggi\nEnd Sub',
      uses: [{ label: 'Memakai larik (Dim nama(…))', re: /\bdim\s+\w+\s*\(/i }],
      alts: ['Option Explicit\n\nSub LaporanStatistik()\n    Dim data(1 To 5) As Double\n    Dim i As Long, jumlah As Double, tinggi As Double\n    For i = 1 To 5\n        data(i) = Cells(i + 1, 5).Value\n        jumlah = jumlah + data(i)\n        If data(i) > tinggi Then tinggi = data(i)\n    Next i\n    MsgBox "Rata-rata: " & (jumlah / (UBound(data) - LBound(data) + 1)) & " | Tertinggi: " & tinggi\nEnd Sub'],
      misconceptions: [{ id: 'bagi-empat', re: /\/\s*4\b/, text: 'Ada 5 nilai, bukan 4. Bagi dengan jumlah elemen: UBound(data) - LBound(data) + 1.' }],
      wrongs: [{ code: 'Option Explicit\n\nSub LaporanStatistik()\n    Dim data(1 To 5) As Double\n    Dim i As Long, jumlah As Double, tinggi As Double\n    For i = 1 To 5\n        data(i) = Cells(i + 1, 5).Value\n        jumlah = jumlah + data(i)\n        If data(i) > tinggi Then tinggi = data(i)\n    Next i\n    MsgBox "Rata-rata: " & (jumlah / 4) & " | Tertinggi: " & tinggi\nEnd Sub', tip: 'bagi-empat' }],
      quiz: { q: 'Dim a(1 To 5) As Long punya berapa elemen?', options: ['4', '5', '6', 'Tergantung isi'], answer: 1, why: 'Indeks 1 sampai 5 → 5 elemen.' },
      data: (rng, vis) => sheetData(withTotals(vis ? CANON5 : randRows(rng, 5))),
      expect: (spec) => { const t = dataRows(spec).map((r) => r[4]); return { cells: {}, messages: [`Rata-rata: ${t.reduce((a, b) => a + b, 0) / 5} | Tertinggi: ${Math.max(...t)}`] }; },
    },
    {
      id: 'rumus-vba', level: 4, title: 'Rumus & WorksheetFunction dari VBA', topic: '.Formula, WorksheetFunction', minutes: 12,
      learn: [
        ['p', 'VBA bisa menulis rumus Excel asli lewat .Formula. Menugaskan rumus ke rentang banyak sel menyesuaikan referensi relatif seperti fill-handle: Range("G2:G6").Formula = "=E2*0.1" mengisi G2 = E2*0,1; G3 = E3*0,1; dan seterusnya.'],
        ['code', 'Sub TulisRumus()\n    Range("H2:H6").Formula = "=C2*D2"\n    Range("H7").Formula = "=SUM(H2:H6)"\nEnd Sub', 'TulisRumus', 'Klik sel H2–H7 untuk melihat rumusnya'],
        ['p', 'Alternatifnya, panggil fungsi lembar kerja langsung: Application.WorksheetFunction.Sum(Range("E2:E6")) mengembalikan angka (bukan rumus). Pilih .Formula bila hasil harus ikut berubah saat data berubah.'],
      ],
      task: 'Buat RumusLaporan: (1) isi kolom G dari baris 2 sampai baris terakhir dengan rumus =E2*0,1 (gunakan .Formula pada satu rentang); (2) tulis ke E di bawah baris terakhir jumlah kolom E memakai Application.WorksheetFunction.Sum.',
      entry: 'RumusLaporan', starter: 'Option Explicit\n\nSub RumusLaporan()\n    Dim akhir As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    \n    \nEnd Sub',
      hints: ['Rentang G2 sampai G(akhir) dibuat dengan Range("G2:G" & akhir).', 'Range("G2:G" & akhir).Formula = "=E2*0.1" — bagian rumus ditulis untuk baris pertama saja.', 'Cells(akhir + 1, 5).Value = Application.WorksheetFunction.Sum(Range("E2:E" & akhir))'],
      solution: 'Option Explicit\n\nSub RumusLaporan()\n    Dim akhir As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    Range("G2:G" & akhir).Formula = "=E2*0.1"\n    Cells(akhir + 1, 5).Value = Application.WorksheetFunction.Sum(Range("E2:E" & akhir))\nEnd Sub',
      uses: [{ label: 'Memakai .Formula', re: /\.formula\b/i }, { label: 'Memakai WorksheetFunction', re: /worksheetfunction\.sum/i }],
      alts: ['Option Explicit\n\nSub RumusLaporan()\n    Dim baris As Long, akhir As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For baris = 2 To akhir\n        Cells(baris, 7).Formula = "=E" & baris & "*0.1"\n    Next baris\n    Cells(akhir + 1, 5).Value = Application.WorksheetFunction.Sum(Range("E2:E" & akhir))\nEnd Sub'],
      misconceptions: [{ id: 'bukan-rumus', re: /\.value\s*=[^\n]*\*\s*0[.,]1/i, text: 'Tugas meminta rumus hidup (.Formula), bukan angka hasil hitungan (.Value).' }],
      wrongs: [{ code: 'Option Explicit\n\nSub RumusLaporan()\n    Dim baris As Long, akhir As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For baris = 2 To akhir\n        Cells(baris, 7).Value = Cells(baris, 5).Value * 0.1\n    Next baris\n    Cells(akhir + 1, 5).Value = Application.WorksheetFunction.Sum(Range("E2:E" & akhir))\nEnd Sub', tip: 'bukan-rumus' }],
      quiz: { q: 'Mana yang tetap ikut berubah bila data sel E berubah?', options: ['Range("G2").Value = Range("E2").Value * 0.1', 'Range("G2").Formula = "=E2*0.1"', 'Keduanya', 'Tidak keduanya'], answer: 1, why: '.Formula menyimpan rumus hidup; .Value menyimpan angka hasil saat itu saja.' },
      data: (rng, vis) => sheetData(withTotals(vis ? CANON7 : randRows(rng, between(rng, 4, 8)))),
      expect: (spec) => {
        const rows = dataRows(spec); const n = rows.length; const cells = {}; const formulas = {};
        rows.forEach((r, i) => { cells[`Data!G${i + 2}`] = r[4] * 0.1; formulas[`Data!G${i + 2}`] = true; });
        cells[`Data!E${n + 2}`] = rows.reduce((s, r) => s + r[4], 0);
        return { cells, formulas };
      },
    },
  ]);
})(typeof globalThis !== 'undefined' ? globalThis : this);
