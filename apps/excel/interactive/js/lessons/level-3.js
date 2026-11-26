/* lessons/level-3.js — pelajaran Level 3. Didaftarkan ke VBALessons lewat register(). Lihat docs/PANDUAN-PELAJARAN-VBA.md. */
(function (g) {
  'use strict';
  const { pick, between, total, randRows, tiered, withTotals, sheetData, sizeOf, dataRows, cellsFor, komisiOf, zonaOf, rgb, pph, fixedRng, CANON5, CANON7, HEAD, PRODUCTS, REGIONS } = g.VBALessons.helpers;

  g.VBALessons.register([
    {
      id: 'if-else', level: 3, title: 'Mengambil keputusan dengan If', topic: 'If … Then … Else', minutes: 10,
      learn: [
        ['p', 'If…Then…Else memilih tindakan berdasarkan kondisi. Kombinasikan dengan For agar setiap baris dinilai satu per satu.'],
        ['code', 'Sub TandaiBesar()\n    Dim baris As Long\n    For baris = 2 To 6\n        If Cells(baris, 3).Value >= 3 Then\n            Cells(baris, 8).Value = "Banyak"\n        Else\n            Cells(baris, 8).Value = "Sedikit"\n        End If\n    Next baris\nEnd Sub', 'TandaiBesar', 'Menandai jumlah barang ≥ 3'],
        ['tip', 'Operator pembanding: = sama dengan, <> tidak sama, > < >= <=. Perhatikan: = di dalam If berarti "dibandingkan", bukan "isi".'],
      ],
      task: 'Kolom E sudah berisi total. Buat TandaiTargetPenjualan: untuk setiap baris data, tulis di kolom F "Target tercapai" jika total ≥ 500000, selain itu "Perlu ditingkatkan".',
      entry: 'TandaiTargetPenjualan', starter: 'Option Explicit\n\nSub TandaiTargetPenjualan()\n    Dim baris As Long, akhir As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    \nEnd Sub',
      hints: ['Gunakan For baris = 2 To akhir dan satu If … Else … End If di dalamnya.', 'Kondisi: Cells(baris, 5).Value >= 500000. Tujuan: Cells(baris, 6).', 'If … Then Cells(baris, 6).Value = "Target tercapai" Else Cells(baris, 6).Value = "Perlu ditingkatkan" End If'],
      solution: 'Option Explicit\n\nSub TandaiTargetPenjualan()\n    Dim baris As Long, akhir As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For baris = 2 To akhir\n        If Cells(baris, 5).Value >= 500000 Then\n            Cells(baris, 6).Value = "Target tercapai"\n        Else\n            Cells(baris, 6).Value = "Perlu ditingkatkan"\n        End If\n    Next baris\nEnd Sub',
      uses: [{ label: 'Memakai If … Then … Else', re: /\bif\b[^\n]*\bthen\b/i }],
      alts: ['Option Explicit\n\nSub TandaiTargetPenjualan()\n    Dim baris As Long, akhir As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For baris = 2 To akhir\n        If Cells(baris, 5).Value < 500000 Then\n            Cells(baris, 6).Value = "Perlu ditingkatkan"\n        Else\n            Cells(baris, 6).Value = "Target tercapai"\n        End If\n    Next baris\nEnd Sub'],
      misconceptions: [{ id: 'batas-tepat', re: /[^<>=]>\s*500000/, text: 'Target tercapai berarti total ≥ 500000, termasuk tepat 500000. Pakai >=, bukan >.' }],
      wrongs: [{ code: 'Option Explicit\n\nSub TandaiTargetPenjualan()\n    Dim baris As Long, akhir As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For baris = 2 To akhir\n        If Cells(baris, 5).Value > 500000 Then\n            Cells(baris, 6).Value = "Target tercapai"\n        Else\n            Cells(baris, 6).Value = "Perlu ditingkatkan"\n        End If\n    Next baris\nEnd Sub', tip: 'batas-tepat' }],
      quiz: { q: 'Apa arti If a <> b Then?', options: ['a sama dengan b', 'a tidak sama dengan b', 'a lebih besar dari b', 'a diisi dengan b'], answer: 1, why: '<> berarti tidak sama dengan.' },
      data: (rng, vis) => sheetData(withTotals(vis ? CANON7 : randRows(rng, between(rng, 4, 9)))),
      expect: (spec) => ({ cells: cellsFor(spec, (r, i) => ({ [`Data!F${i + 2}`]: total(r) >= 500000 ? 'Target tercapai' : 'Perlu ditingkatkan' })) }),
    },
    {
      id: 'elseif', level: 3, title: 'Beberapa tingkat keputusan', topic: 'ElseIf', minutes: 10,
      learn: [
        ['p', 'Untuk lebih dari dua kemungkinan, sambungkan ElseIf. VBA memeriksa dari atas ke bawah dan berhenti pada kondisi pertama yang benar — urutan kondisi sangat penting.'],
        ['code', 'Sub BeriNilai()\n    Dim baris As Long\n    For baris = 2 To 6\n        If Cells(baris, 3).Value >= 4 Then\n            Cells(baris, 8).Value = "A"\n        ElseIf Cells(baris, 3).Value >= 2 Then\n            Cells(baris, 8).Value = "B"\n        Else\n            Cells(baris, 8).Value = "C"\n        End If\n    Next baris\nEnd Sub', 'BeriNilai', 'Tiga tingkat'],
        ['warn', 'Urutkan dari syarat paling ketat. Jika kondisi ">= 2" ditulis lebih dulu, baris dengan nilai 4 ikut tertangkap di situ dan tidak pernah mendapat "A".'],
      ],
      task: 'Buat HitungKomisi: untuk setiap baris, tulis komisi di kolom G berdasarkan total (kolom E): total ≥ Rp1.000.000 → 5% dari total; total ≥ Rp500.000 → 2%; selain itu 0.',
      entry: 'HitungKomisi', starter: 'Option Explicit\n\nSub HitungKomisi()\n    Dim baris As Long, akhir As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    \nEnd Sub',
      hints: ['Gunakan If … ElseIf … Else dan periksa batas tertinggi (1.000.000) lebih dulu.', 'Setiap cabang menulis ke Cells(baris, 7): total × 0,05, total × 0,02, atau 0.', 'If Cells(baris,5).Value >= 1000000 Then … ElseIf Cells(baris,5).Value >= 500000 Then … Else … End If'],
      solution: 'Option Explicit\n\nSub HitungKomisi()\n    Dim baris As Long, akhir As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For baris = 2 To akhir\n        If Cells(baris, 5).Value >= 1000000 Then\n            Cells(baris, 7).Value = Cells(baris, 5).Value * 0.05\n        ElseIf Cells(baris, 5).Value >= 500000 Then\n            Cells(baris, 7).Value = Cells(baris, 5).Value * 0.02\n        Else\n            Cells(baris, 7).Value = 0\n        End If\n    Next baris\nEnd Sub',
      uses: [{ label: 'Memakai ElseIf', re: /\belseif\b/i }],
      alts: ['Option Explicit\n\nSub HitungKomisi()\n    Dim baris As Long, akhir As Long, pct As Double\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For baris = 2 To akhir\n        If Cells(baris, 5).Value >= 1000000 Then\n            pct = 0.05\n        ElseIf Cells(baris, 5).Value >= 500000 Then\n            pct = 0.02\n        Else\n            pct = 0\n        End If\n        Cells(baris, 7).Value = Cells(baris, 5).Value * pct\n    Next baris\nEnd Sub'],
      misconceptions: [{ id: 'urutan-terbalik', re: /if[^\n]*>=\s*500000[\s\S]*elseif[^\n]*>=\s*1000000/i, text: 'Urutan kondisi terbalik: periksa batas tertinggi (1.000.000) lebih dulu, kalau tidak total besar tertangkap di cabang 500.000.' }],
      wrongs: [{ code: 'Option Explicit\n\nSub HitungKomisi()\n    Dim baris As Long, akhir As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For baris = 2 To akhir\n        If Cells(baris, 5).Value >= 500000 Then\n            Cells(baris, 7).Value = Cells(baris, 5).Value * 0.02\n        ElseIf Cells(baris, 5).Value >= 1000000 Then\n            Cells(baris, 7).Value = Cells(baris, 5).Value * 0.05\n        Else\n            Cells(baris, 7).Value = 0\n        End If\n    Next baris\nEnd Sub', tip: 'urutan-terbalik' }],
      quiz: { q: 'Pada If x>=2 … ElseIf x>=4 …, apa yang terjadi saat x = 5?', options: ['Cabang x>=4 dijalankan', 'Cabang x>=2 dijalankan, ElseIf dilewati', 'Keduanya dijalankan', 'Error'], answer: 1, why: 'If berhenti pada kondisi pertama yang benar; urutan harus dari yang paling ketat.' },
      data: (rng, vis) => sheetData(withTotals(vis ? CANON7 : tiered(rng, between(rng, 4, 9)))),
      expect: (spec) => ({ cells: cellsFor(spec, (r, i) => ({ [`Data!G${i + 2}`]: komisiOf(total(r)) })) }),
    },
    {
      id: 'select-case', level: 3, title: 'Memilih dari banyak pilihan', topic: 'Select Case', minutes: 10,
      learn: [
        ['p', 'Select Case lebih rapi daripada ElseIf panjang saat satu nilai dicocokkan dengan banyak kemungkinan. Satu Case boleh memuat beberapa nilai (dipisah koma), rentang (1 To 5), atau pembanding (Is > 10).'],
        ['code', 'Sub KelompokJumlah()\n    Dim baris As Long\n    For baris = 2 To 6\n        Select Case Cells(baris, 3).Value\n            Case 1\n                Cells(baris, 8).Value = "Satuan"\n            Case 2 To 3\n                Cells(baris, 8).Value = "Sedang"\n            Case Else\n                Cells(baris, 8).Value = "Grosir"\n        End Select\n    Next baris\nEnd Sub', 'KelompokJumlah', 'Case dengan nilai, rentang, dan Else'],
        ['tip', 'Case Else menangkap semua yang tidak cocok — selalu sertakan agar tidak ada nilai yang terlewat.'],
      ],
      task: 'Buat TentukanZona: tulis zona ongkir di kolom G berdasarkan Wilayah (kolom A) dengan Select Case — Jabodetabek → "Zona 1"; Jawa Barat, Jawa Tengah, Jawa Timur → "Zona 2"; Bali, Sumatera Utara → "Zona 3"; lainnya → "Zona 4".',
      entry: 'TentukanZona', starter: 'Option Explicit\n\nSub TentukanZona()\n    Dim baris As Long, akhir As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    \nEnd Sub',
      hints: ['Di dalam For, buka Select Case Cells(baris, 1).Value.', 'Satu Case boleh berisi beberapa teks dipisah koma: Case "Jawa Barat", "Jawa Tengah", "Jawa Timur".', 'Case "Jabodetabek" → Zona 1 | Case "Jawa Barat", … → Zona 2 | Case "Bali", "Sumatera Utara" → Zona 3 | Case Else → Zona 4'],
      solution: 'Option Explicit\n\nSub TentukanZona()\n    Dim baris As Long, akhir As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For baris = 2 To akhir\n        Select Case Cells(baris, 1).Value\n            Case "Jabodetabek"\n                Cells(baris, 7).Value = "Zona 1"\n            Case "Jawa Barat", "Jawa Tengah", "Jawa Timur"\n                Cells(baris, 7).Value = "Zona 2"\n            Case "Bali", "Sumatera Utara"\n                Cells(baris, 7).Value = "Zona 3"\n            Case Else\n                Cells(baris, 7).Value = "Zona 4"\n        End Select\n    Next baris\nEnd Sub',
      uses: [{ label: 'Memakai Select Case', re: /\bselect\s+case\b/i }],
      alts: ['Option Explicit\n\nSub TentukanZona()\n    Dim baris As Long, akhir As Long, z As String\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For baris = 2 To akhir\n        Select Case Cells(baris, 1).Value\n            Case "Jabodetabek": z = "Zona 1"\n            Case "Jawa Barat", "Jawa Tengah", "Jawa Timur": z = "Zona 2"\n            Case "Bali", "Sumatera Utara": z = "Zona 3"\n            Case Else: z = "Zona 4"\n        End Select\n        Cells(baris, 7).Value = z\n    Next baris\nEnd Sub'],
      misconceptions: [{ id: 'case-or', re: /case\s+""\s+or\b/i, text: 'Beberapa nilai dalam satu Case dipisah koma: Case "A", "B" — bukan Or.' }],
      wrongs: [{ code: 'Option Explicit\n\nSub TentukanZona()\n    Dim baris As Long, akhir As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For baris = 2 To akhir\n        Select Case Cells(baris, 1).Value\n            Case "Jawa Barat" Or "Jawa Tengah"\n                Cells(baris, 7).Value = "Zona 2"\n            Case Else\n                Cells(baris, 7).Value = "Zona 4"\n        End Select\n    Next baris\nEnd Sub', tip: 'case-or' }],
      quiz: { q: 'Case 5 To 9 cocok untuk nilai…', options: ['5 sampai 9 (termasuk keduanya)', 'hanya 5 dan 9', '6 sampai 8', 'lebih dari 9'], answer: 0, why: 'To membentuk rentang inklusif.' },
      data: (rng, vis) => sheetData(withTotals(vis ? CANON7 : randRows(rng, between(rng, 6, 10)))),
      expect: (spec) => ({ cells: cellsFor(spec, (r, i) => ({ [`Data!G${i + 2}`]: zonaOf(r[0]) })) }),
    },
    {
      id: 'and-or', level: 3, title: 'Menggabungkan syarat', topic: 'And, Or, Not', minutes: 10,
      learn: [
        ['p', 'And mensyaratkan kedua kondisi benar; Or cukup salah satu; Not membalik. Saat dicampur, And dihitung lebih dulu daripada Or — pakai tanda kurung agar maksudnya jelas.'],
        ['code', 'Sub TandaiKhusus()\n    Dim baris As Long\n    For baris = 2 To 6\n        If Cells(baris, 3).Value >= 3 And Cells(baris, 4).Value >= 150000 Then\n            Cells(baris, 8).Value = "Besar"\n        End If\n    Next baris\nEnd Sub', 'TandaiKhusus', 'Dua syarat sekaligus'],
        ['warn', 'VBA tidak "short-circuit": pada A And B, kedua sisi selalu dihitung. Itu sebabnya If IsNumeric(x) And x > 0 bisa error bila x berisi teks.'],
      ],
      task: 'Buat TandaiPrioritas: tulis di kolom G "Prioritas" bila (Jumlah ≥ 3 dan Total ≥ 500000) atau Wilayah = "Bali"; selain itu tulis "Reguler". Kolom E sudah berisi total.',
      entry: 'TandaiPrioritas', starter: 'Option Explicit\n\nSub TandaiPrioritas()\n    Dim baris As Long, akhir As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    \nEnd Sub',
      hints: ['Satu If dengan dua bagian: sebuah And di dalam tanda kurung, lalu Or untuk syarat wilayah.', 'If (Cells(baris,3).Value >= 3 And Cells(baris,5).Value >= 500000) Or Cells(baris,1).Value = "Bali" Then', 'Cabang Then tulis "Prioritas", Else tulis "Reguler", ke Cells(baris, 7).'],
      solution: 'Option Explicit\n\nSub TandaiPrioritas()\n    Dim baris As Long, akhir As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For baris = 2 To akhir\n        If (Cells(baris, 3).Value >= 3 And Cells(baris, 5).Value >= 500000) Or Cells(baris, 1).Value = "Bali" Then\n            Cells(baris, 7).Value = "Prioritas"\n        Else\n            Cells(baris, 7).Value = "Reguler"\n        End If\n    Next baris\nEnd Sub',
      uses: [{ label: 'Memakai And dan Or', re: /\band\b[\s\S]*\bor\b|\bor\b[\s\S]*\band\b/i }],
      alts: ['Option Explicit\n\nSub TandaiPrioritas()\n    Dim baris As Long, akhir As Long, p As Boolean\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For baris = 2 To akhir\n        p = (Cells(baris, 3).Value >= 3 And Cells(baris, 5).Value >= 500000) Or (Cells(baris, 1).Value = "Bali")\n        If p Then Cells(baris, 7).Value = "Prioritas" Else Cells(baris, 7).Value = "Reguler"\n    Next baris\nEnd Sub'],
      misconceptions: [{ id: 'wilayah-and', re: /\)\s*and\s+cells\s*\(\s*baris\s*,\s*1/i, text: 'Syarat wilayah Bali berdiri sendiri (ATAU), bukan syarat tambahan. Sambungkan dengan Or.' }],
      wrongs: [{ code: 'Option Explicit\n\nSub TandaiPrioritas()\n    Dim baris As Long, akhir As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For baris = 2 To akhir\n        If (Cells(baris, 3).Value >= 3 And Cells(baris, 5).Value >= 500000) And Cells(baris, 1).Value = "Bali" Then\n            Cells(baris, 7).Value = "Prioritas"\n        Else\n            Cells(baris, 7).Value = "Reguler"\n        End If\n    Next baris\nEnd Sub', tip: 'wilayah-and' }],
      quiz: { q: 'True Or False And False bernilai…', options: ['True', 'False', 'Error', 'Tergantung'], answer: 0, why: 'And dihitung lebih dulu: False And False = False; lalu True Or False = True.' },
      data: (rng, vis) => sheetData(withTotals(vis ? CANON7 : randRows(rng, between(rng, 5, 10)))),
      expect: (spec) => ({ cells: cellsFor(spec, (r, i) => ({ [`Data!G${i + 2}`]: ((r[2] >= 3 && total(r) >= 500000) || r[0] === 'Bali') ? 'Prioritas' : 'Reguler' })) }),
    },
  ]);
})(typeof globalThis !== 'undefined' ? globalThis : this);
