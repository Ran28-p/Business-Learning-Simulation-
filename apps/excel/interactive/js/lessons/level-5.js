/* lessons/level-5.js — pelajaran Level 5. Didaftarkan ke VBALessons lewat register(). Lihat docs/PANDUAN-PELAJARAN-VBA.md. */
(function (g) {
  'use strict';
  const { pick, between, total, randRows, tiered, withTotals, sheetData, sizeOf, dataRows, cellsFor, komisiOf, zonaOf, rgb, pph, fixedRng, CANON5, CANON7, HEAD, PRODUCTS, REGIONS } = g.VBALessons.helpers;

  g.VBALessons.register([
    {
      id: 'kasus-rekap', level: 5, title: 'Kasus 1 — Rekap penjualan per wilayah', topic: 'Banyak lembar kerja', minutes: 15, caseStudy: true,
      learn: [
        ['p', 'Skenario: staf keuangan menerima data transaksi di lembar "Data" dan harus membuat ringkasan per wilayah di lembar "Rekap". Dulu dilakukan manual setiap akhir bulan; sekarang cukup satu makro.'],
        ['p', 'Untuk berpindah lembar gunakan Worksheets("Nama"). Simpan ke variabel bertipe Worksheet agar kode lebih ringkas: Set ws = Worksheets("Data"). Kata Set wajib untuk menugaskan objek.'],
        ['code', 'Sub CobaDuaLembar()\n    Dim ws As Worksheet\n    Set ws = Worksheets("Data")\n    Worksheets("Rekap").Range("D1").Value = ws.Cells(2, 4).Value\nEnd Sub', 'CobaDuaLembar', 'Membaca dari satu lembar, menulis ke lembar lain'],
        ['tip', 'Pola rekap: untuk setiap wilayah di lembar Rekap, loop seluruh baris Data; bila wilayahnya sama, tambahkan Total ke variabel penampung; tulis hasilnya di sebelah nama wilayah.'],
      ],
      task: 'Buat RekapPerWilayah. Lembar "Rekap" berisi daftar wilayah di A2:A5. Hitung total penjualan (kolom D di lembar "Data") untuk tiap wilayah dan tulis ke kolom B lembar "Rekap" di baris wilayah yang sama.',
      entry: 'RekapPerWilayah',
      starter: 'Option Explicit\n\nSub RekapPerWilayah()\n    Dim wsData As Worksheet, wsRekap As Worksheet\n    Dim i As Long, j As Long, akhir As Long, jumlah As Double\n    Set wsData = Worksheets("Data")\n    Set wsRekap = Worksheets("Rekap")\n    akhir = wsData.Cells(wsData.Rows.Count, 1).End(xlUp).Row\n    \nEnd Sub',
      hints: ['Loop luar: i = 2 To 5 untuk setiap wilayah di Rekap. Loop dalam: j = 2 To akhir untuk baris Data.', 'Bila wsData.Cells(j, 1).Value = wsRekap.Cells(i, 1).Value, tambahkan wsData.Cells(j, 4).Value ke jumlah. Reset jumlah = 0 di awal tiap wilayah.', 'Setelah loop dalam: wsRekap.Cells(i, 2).Value = jumlah'],
      solution: 'Option Explicit\n\nSub RekapPerWilayah()\n    Dim wsData As Worksheet, wsRekap As Worksheet\n    Dim i As Long, j As Long, akhir As Long, jumlah As Double\n    Set wsData = Worksheets("Data")\n    Set wsRekap = Worksheets("Rekap")\n    akhir = wsData.Cells(wsData.Rows.Count, 1).End(xlUp).Row\n    For i = 2 To 5\n        jumlah = 0\n        For j = 2 To akhir\n            If wsData.Cells(j, 1).Value = wsRekap.Cells(i, 1).Value Then\n                jumlah = jumlah + wsData.Cells(j, 4).Value\n            End If\n        Next j\n        wsRekap.Cells(i, 2).Value = jumlah\n    Next i\nEnd Sub',
      uses: [{ label: 'Memakai lembar kerja (Worksheets)', re: /\bworksheets\s*\(/i }],
      alts: ['Option Explicit\n\nSub RekapPerWilayah()\n    Dim wsData As Worksheet, wsRekap As Worksheet\n    Dim i As Long, akhir As Long\n    Set wsData = Worksheets("Data")\n    Set wsRekap = Worksheets("Rekap")\n    akhir = wsData.Cells(wsData.Rows.Count, 1).End(xlUp).Row\n    For i = 2 To 5\n        wsRekap.Cells(i, 2).Value = Application.WorksheetFunction.SumIf(wsData.Range("A2:A" & akhir), wsRekap.Cells(i, 1).Value, wsData.Range("D2:D" & akhir))\n    Next i\nEnd Sub'],
      misconceptions: [{ id: 'lupa-reset', re: /jumlah\s*=\s*0/i, missing: true, text: 'Setel ulang jumlah = 0 di awal setiap wilayah. Kalau tidak, total wilayah sebelumnya ikut menumpuk.' }],
      wrongs: [{ code: 'Option Explicit\n\nSub RekapPerWilayah()\n    Dim wsData As Worksheet, wsRekap As Worksheet\n    Dim i As Long, j As Long, akhir As Long, jumlah As Double\n    Set wsData = Worksheets("Data")\n    Set wsRekap = Worksheets("Rekap")\n    akhir = wsData.Cells(wsData.Rows.Count, 1).End(xlUp).Row\n    For i = 2 To 5\n        For j = 2 To akhir\n            If wsData.Cells(j, 1).Value = wsRekap.Cells(i, 1).Value Then jumlah = jumlah + wsData.Cells(j, 4).Value\n        Next j\n        wsRekap.Cells(i, 2).Value = jumlah\n    Next i\nEnd Sub', tip: 'lupa-reset' }],
      regulasi: { status: 'bukan-regulasi' },
      quiz: { q: 'Mengapa memakai Set pada Set ws = Worksheets("Data")?', options: ['Untuk menugaskan objek (bukan nilai biasa)', 'Agar lembar dikunci', 'Agar lebih cepat', 'Tidak perlu, hanya gaya'], answer: 0, why: 'Variabel objek (Worksheet, Range) harus diisi dengan Set.' },
      data: (rng, vis) => {
        const regs = ['Jabodetabek', 'Jawa Barat', 'Bali', 'Sumatera Utara'];
        const rr = vis ? fixedRng(5) : rng;
        const n = vis ? 9 : between(rr, 6, 12);
        const rows = [['Wilayah', 'Produk', 'Jumlah', 'Total']];
        for (let i = 0; i < n; i++) { const p = pick(rr, PRODUCTS); const q = between(rr, 1, 5); rows.push([vis ? regs[i % 4] : pick(rr, regs), p[0], q, q * p[1]]); }
        return { sheets: { Data: rows, Rekap: [['Wilayah', 'Total'], ['Jabodetabek'], ['Jawa Barat'], ['Bali'], ['Sumatera Utara']] } };
      },
      expect: (spec) => {
        const cells = {};
        ['Jabodetabek', 'Jawa Barat', 'Bali', 'Sumatera Utara'].forEach((w, i) => { cells[`Rekap!B${i + 2}`] = spec.sheets.Data.slice(1).filter((r) => r[0] === w).reduce((s, r) => s + r[3], 0); });
        return { cells };
      },
    },
    {
      id: 'kasus-gaji', level: 5, title: 'Kasus 2 — Slip gaji karyawan', topic: 'Const & perhitungan', minutes: 15, caseStudy: true,
      learn: [
        ['p', 'Skenario: bagian HR menyiapkan ringkasan penggajian bulanan. Tiap karyawan punya Gaji Pokok, Tunjangan, dan Jam Lembur. Komponen tarif ditulis sebagai konstanta (Const) di bagian atas agar mudah diperbarui tanpa menyentuh logika.'],
        ['code', 'Const TARIF_LEMBUR As Long = 25000\n\nSub ContohKonstanta()\n    Dim jam As Long\n    jam = Cells(2, 4).Value\n    Cells(2, 8).Value = jam * TARIF_LEMBUR\nEnd Sub', 'ContohKonstanta', 'Konstanta tidak bisa diubah di tengah program'],
        ['warn', 'Angka tarif pada latihan ini hanya ilustrasi (iuran 3%, lembur Rp25.000/jam) dan bukan acuan peraturan ketenagakerjaan atau BPJS terkini. Untuk perhitungan sebenarnya, rujuk ketentuan yang berlaku.'],
        ['tip', 'Menaruh angka "ajaib" langsung di rumus menyulitkan perawatan. Const memberi nama pada angka itu.'],
      ],
      task: 'Buat HitungGaji. Pada lembar "Gaji", kolom: A Nama, B Gaji Pokok, C Tunjangan, D Jam Lembur. Isi E = Bruto (Pokok + Tunjangan + Jam Lembur × TARIF_LEMBUR), F = Iuran (TARIF_IURAN × Gaji Pokok), G = Bersih (Bruto − Iuran). Gunakan Const TARIF_LEMBUR = 25000 dan TARIF_IURAN = 0,03. Tampilkan juga: Total gaji bersih: <angka>',
      entry: 'HitungGaji',
      starter: 'Option Explicit\n\nConst TARIF_LEMBUR As Long = 25000\nConst TARIF_IURAN As Double = 0.03\n\nSub HitungGaji()\n    Dim baris As Long, akhir As Long, totalBersih As Double\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    \nEnd Sub',
      hints: ['Loop untuk setiap karyawan. Di dalam loop: bruto dulu (E), lalu iuran (F), lalu bersih (G).', 'E = B + C + D × TARIF_LEMBUR; F = B × TARIF_IURAN; G = E − F. Tambahkan G ke totalBersih.', 'Setelah loop: MsgBox "Total gaji bersih: " & totalBersih'],
      solution: 'Option Explicit\n\nConst TARIF_LEMBUR As Long = 25000\nConst TARIF_IURAN As Double = 0.03\n\nSub HitungGaji()\n    Dim baris As Long, akhir As Long, totalBersih As Double\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For baris = 2 To akhir\n        Cells(baris, 5).Value = Cells(baris, 2).Value + Cells(baris, 3).Value + Cells(baris, 4).Value * TARIF_LEMBUR\n        Cells(baris, 6).Value = Cells(baris, 2).Value * TARIF_IURAN\n        Cells(baris, 7).Value = Cells(baris, 5).Value - Cells(baris, 6).Value\n        totalBersih = totalBersih + Cells(baris, 7).Value\n    Next baris\n    MsgBox "Total gaji bersih: " & totalBersih\nEnd Sub',
      uses: [{ label: 'Memakai konstanta (Const)', re: /\bconst\b/i }],
      alts: ['Option Explicit\n\nConst TARIF_LEMBUR As Long = 25000\nConst TARIF_IURAN As Double = 0.03\n\nSub HitungGaji()\n    Dim baris As Long, akhir As Long, totalBersih As Double\n    Dim bruto As Double, iuran As Double\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For baris = 2 To akhir\n        bruto = Cells(baris, 2).Value + Cells(baris, 3).Value + Cells(baris, 4).Value * TARIF_LEMBUR\n        iuran = Cells(baris, 2).Value * TARIF_IURAN\n        Cells(baris, 5).Value = bruto\n        Cells(baris, 6).Value = iuran\n        Cells(baris, 7).Value = bruto - iuran\n        totalBersih = totalBersih + (bruto - iuran)\n    Next baris\n    MsgBox "Total gaji bersih: " & totalBersih\nEnd Sub'],
      misconceptions: [{ id: 'iuran-dari-bruto', re: /cells\s*\(\s*baris\s*,\s*5\s*\)\.value\s*\*\s*tarif_iuran/i, text: 'Iuran dihitung dari Gaji Pokok (kolom B), bukan dari Bruto.' }],
      wrongs: [{ code: 'Option Explicit\n\nConst TARIF_LEMBUR As Long = 25000\nConst TARIF_IURAN As Double = 0.03\n\nSub HitungGaji()\n    Dim baris As Long, akhir As Long, totalBersih As Double\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For baris = 2 To akhir\n        Cells(baris, 5).Value = Cells(baris, 2).Value + Cells(baris, 3).Value + Cells(baris, 4).Value * TARIF_LEMBUR\n        Cells(baris, 6).Value = Cells(baris, 5).Value * TARIF_IURAN\n        Cells(baris, 7).Value = Cells(baris, 5).Value - Cells(baris, 6).Value\n        totalBersih = totalBersih + Cells(baris, 7).Value\n    Next baris\n    MsgBox "Total gaji bersih: " & totalBersih\nEnd Sub', tip: 'iuran-dari-bruto' }],
      regulasi: { status: 'ilustrasi', catatan: 'Tarif lembur dan iuran fiktif untuk latihan; bukan acuan peraturan ketenagakerjaan/BPJS.' },
      quiz: { q: 'Keuntungan utama Const dibanding menulis angka langsung?', options: ['Hitungan lebih cepat', 'Tarif diberi nama dan cukup diubah di satu tempat', 'Excel menghitung otomatis', 'Mengganti tipe data'], answer: 1, why: 'Angka bernama mudah dibaca dan cukup diubah sekali.' },
      data: (rng, vis) => {
        const names = ['Andi', 'Bela', 'Citra', 'Dimas', 'Eka', 'Farhan', 'Gita', 'Hadi'];
        const n = vis ? 5 : between(rng, 3, 8);
        const rows = [['Nama', 'Gaji Pokok', 'Tunjangan', 'Jam Lembur', 'Bruto', 'Iuran', 'Bersih']];
        for (let i = 0; i < n; i++) rows.push([names[i], vis ? [4500000, 6000000, 8500000, 5000000, 12000000][i] : between(rng, 9, 24) * 500000, vis ? [500000, 750000, 1000000, 250000, 1500000][i] : between(rng, 1, 6) * 250000, vis ? [10, 0, 6, 20, 4][i] : between(rng, 0, 20)]);
        return { sheets: { Gaji: rows } };
      },
      expect: (spec) => {
        const cells = {}; let sum = 0;
        spec.sheets.Gaji.slice(1).forEach((r, i) => {
          const b = r[1] + r[2] + r[3] * 25000; const iu = r[1] * 0.03; const bs = b - iu; sum += bs;
          cells[`Gaji!E${i + 2}`] = b; cells[`Gaji!F${i + 2}`] = iu; cells[`Gaji!G${i + 2}`] = bs;
        });
        return { cells, messages: [`Total gaji bersih: ${sum}`] };
      },
    },
    {
      id: 'kasus-pph', level: 5, title: 'Kasus 3 — Tarif pajak progresif', topic: 'Function bertingkat', minutes: 15, caseStudy: true,
      learn: [
        ['p', 'Skenario: konsultan pajak ingin fungsi sendiri untuk menghitung pajak penghasilan orang pribadi atas Penghasilan Kena Pajak (PKP) setahun dengan tarif progresif — setiap lapisan penghasilan dikenai tarif berbeda, dan hanya bagian yang masuk lapisan itu yang dikalikan tarifnya.'],
        ['list', ['Sampai Rp60.000.000: 5%', 'Di atas Rp60 juta sampai Rp250 juta: 15%', 'Di atas Rp250 juta sampai Rp500 juta: 25%', 'Di atas Rp500 juta sampai Rp5 miliar: 30%', 'Di atas Rp5 miliar: 35%']],
        ['p', 'Contoh PKP Rp100.000.000: 60 juta × 5% = 3 juta; sisa 40 juta × 15% = 6 juta; total Rp9.000.000.'],
        ['warn', 'Tarif di atas mengikuti Pasal 17 ayat (1) huruf a UU PPh sebagaimana diubah UU HPP dan dipakai sebagai bahan latihan. Dalam praktik, selalu cek ketentuan terbaru sebelum menghitung kewajiban pajak sebenarnya.'],
        ['tip', 'Cara termudah: mulai dari lapisan teratas dan kurangi PKP setiap kali satu lapisan selesai dihitung, atau hitung dengan batas lapisan kumulatif.'],
      ],
      task: 'Buat Function HitungPPh(pkp As Double) As Double yang mengembalikan pajak progresif di atas. PKP ≤ 0 menghasilkan 0.',
      entry: 'HitungPPh', starter: 'Option Explicit\n\nFunction HitungPPh(pkp As Double) As Double\n    \nEnd Function',
      hints: ['Gunakan beberapa If/ElseIf berdasarkan besarnya PKP, dengan batas 60 juta, 250 juta, 500 juta, dan 5 miliar.', 'Rumus kumulatif: ≤60jt → pkp×5%; ≤250jt → 3jt + (pkp−60jt)×15%; ≤500jt → 31,5jt + (pkp−250jt)×25%; ≤5M → 94jt + (pkp−500jt)×30%; lainnya → 1.444jt + (pkp−5M)×35%.', 'If pkp <= 0 Then HitungPPh = 0 ElseIf pkp <= 60000000 Then HitungPPh = pkp * 0.05 ElseIf … (lengkapi tiap lapisan)'],
      solution: 'Option Explicit\n\nFunction HitungPPh(pkp As Double) As Double\n    If pkp <= 0 Then\n        HitungPPh = 0\n    ElseIf pkp <= 60000000 Then\n        HitungPPh = pkp * 0.05\n    ElseIf pkp <= 250000000 Then\n        HitungPPh = 3000000 + (pkp - 60000000) * 0.15\n    ElseIf pkp <= 500000000 Then\n        HitungPPh = 31500000 + (pkp - 250000000) * 0.25\n    ElseIf pkp <= 5000000000 Then\n        HitungPPh = 94000000 + (pkp - 500000000) * 0.3\n    Else\n        HitungPPh = 1444000000 + (pkp - 5000000000) * 0.35\n    End If\nEnd Function',
      alts: ['Option Explicit\n\nFunction HitungPPh(pkp As Double) As Double\n    Dim sisa As Double, pajak As Double\n    If pkp <= 0 Then Exit Function\n    sisa = pkp\n    If sisa > 5000000000# Then pajak = pajak + (sisa - 5000000000#) * 0.35: sisa = 5000000000#\n    If sisa > 500000000 Then pajak = pajak + (sisa - 500000000) * 0.3: sisa = 500000000\n    If sisa > 250000000 Then pajak = pajak + (sisa - 250000000) * 0.25: sisa = 250000000\n    If sisa > 60000000 Then pajak = pajak + (sisa - 60000000) * 0.15: sisa = 60000000\n    pajak = pajak + sisa * 0.05\n    HitungPPh = pajak\nEnd Function'],
      misconceptions: [{ id: 'tarif-datar', re: /hitungpph\s*=\s*pkp\s*\*\s*0[.,]\d+\s*$/im, text: 'Tarif progresif berlaku per lapisan: jangan mengalikan seluruh PKP dengan satu tarif. Hitung bagian yang masuk tiap lapisan.' }],
      wrongs: [{ code: 'Option Explicit\n\nFunction HitungPPh(pkp As Double) As Double\n    If pkp <= 0 Then\n        HitungPPh = 0\n    ElseIf pkp <= 60000000 Then\n        HitungPPh = pkp * 0.05\n    ElseIf pkp <= 250000000 Then\n        HitungPPh = pkp * 0.15\n    ElseIf pkp <= 500000000 Then\n        HitungPPh = pkp * 0.25\n    ElseIf pkp <= 5000000000# Then\n        HitungPPh = pkp * 0.3\n    Else\n        HitungPPh = pkp * 0.35\n    End If\nEnd Function', tip: 'tarif-datar' }],
      regulasi: { status: 'belum-ditinjau', sumber: 'UU PPh Pasal 17 ayat (1) huruf a sebagaimana diubah UU HPP (lapisan 5%/15%/25%/30%/35%).', terakhirDicek: null, catatan: 'Belum ditinjau ahli pajak; cek peraturan terbaru sebelum dipakai di pelatihan.' },
      quiz: { q: 'PKP Rp100 juta pada tarif progresif di atas dikenai pajak…', options: ['Rp15.000.000 (100 juta × 15%)', 'Rp9.000.000 (60 jt × 5% + 40 jt × 15%)', 'Rp5.000.000', 'Rp25.000.000'], answer: 1, why: 'Tarif progresif berlaku per lapisan, bukan pada seluruh penghasilan.' },
      data: () => sheetData(CANON5),
      fn: { cases: [0, -5, 25000000, 60000000, 100000000, 250000000, 300000000, 500000000, 600000000, 5000000000, 6000000000].map((v) => [[v], pph(v)]) },
      expect: () => ({ cells: {} }),
    },
    {
      id: 'kasus-validasi', level: 5, title: 'Kasus 4 — Pemeriksa kualitas data', topic: 'IsNumeric & penanganan data kotor', minutes: 15, caseStudy: true,
      learn: [
        ['p', 'Skenario: data stok dari beberapa cabang digabung dan sering berisi teks seperti "dua" atau "n/a", angka negatif, atau harga 0. Sebelum dipakai, setiap baris harus diperiksa dan diberi tanda.'],
        ['code', 'Sub CobaIsNumeric()\n    Dim baris As Long\n    For baris = 2 To 6\n        If IsNumeric(Cells(baris, 3).Value) Then\n            Cells(baris, 8).Value = "angka"\n        Else\n            Cells(baris, 8).Value = "bukan angka"\n        End If\n    Next baris\nEnd Sub', 'CobaIsNumeric', 'IsNumeric memeriksa apakah nilai dapat dibaca sebagai angka'],
        ['warn', 'Membandingkan teks dengan angka (mis. "dua" > 0) menimbulkan Type mismatch. Karena And tidak short-circuit, pecah pemeriksaannya: periksa IsNumeric dulu dalam If tersendiri, baru bandingkan nilainya.'],
        ['tip', 'Variabel penghitung (jumlahMasalah = jumlahMasalah + 1) memberi ringkasan akhir yang berguna bagi pengguna.'],
      ],
      task: 'Buat PeriksaData. Untuk setiap baris data (kolom: A Kode, B Nama, C Jumlah, D Harga) tulis di kolom E "Cek data" bila Jumlah atau Harga bukan angka, atau bila salah satunya ≤ 0 ; selain itu tulis "OK". Akhiri dengan pesan: Baris bermasalah: <n>',
      entry: 'PeriksaData', starter: 'Option Explicit\n\nSub PeriksaData()\n    Dim baris As Long, akhir As Long, bermasalah As Long, valid As Boolean\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    \nEnd Sub',
      hints: ['Gunakan variabel Boolean valid. Mulai dari True, jadikan False bila ada masalah.', 'Periksa dulu: If Not IsNumeric(jumlah) Or Not IsNumeric(harga) Then valid = False Else (If jumlah <= 0 Or harga <= 0 Then valid = False). Hindari membandingkan teks dengan angka.', 'Teks seperti "dua" atau "n/a" bukan angka: IsNumeric mengembalikan False. Periksa dengan IsNumeric dulu sebelum membandingkan nilainya.'],
      solution: 'Option Explicit\n\nSub PeriksaData()\n    Dim baris As Long, akhir As Long, bermasalah As Long, valid As Boolean\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For baris = 2 To akhir\n        valid = True\n        If Not IsNumeric(Cells(baris, 3).Value) Or Not IsNumeric(Cells(baris, 4).Value) Then\n            valid = False\n        Else\n            If Cells(baris, 3).Value <= 0 Or Cells(baris, 4).Value <= 0 Then valid = False\n        End If\n        If valid Then\n            Cells(baris, 5).Value = "OK"\n        Else\n            Cells(baris, 5).Value = "Cek data"\n            bermasalah = bermasalah + 1\n        End If\n    Next baris\n    MsgBox "Baris bermasalah: " & bermasalah\nEnd Sub',
      uses: [{ label: 'Memakai IsNumeric', re: /\bisnumeric\b/i }],
      alts: ['Option Explicit\n\nSub PeriksaData()\n    Dim baris As Long, akhir As Long, bermasalah As Long, ok As Boolean\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For baris = 2 To akhir\n        ok = False\n        If IsNumeric(Cells(baris, 3).Value) Then\n            If IsNumeric(Cells(baris, 4).Value) Then\n                If Cells(baris, 3).Value > 0 Then\n                    If Cells(baris, 4).Value > 0 Then ok = True\n                End If\n            End If\n        End If\n        If ok Then\n            Cells(baris, 5).Value = "OK"\n        Else\n            Cells(baris, 5).Value = "Cek data"\n            bermasalah = bermasalah + 1\n        End If\n    Next baris\n    MsgBox "Baris bermasalah: " & bermasalah\nEnd Sub'],
      misconceptions: [{ id: 'and-tanpa-shortcircuit', re: /isnumeric\s*\(.*\)\s+and\b/i, text: 'And tidak short-circuit: bagian kanan tetap dihitung walau IsNumeric(...) = False, sehingga teks dibandingkan dengan angka (Type mismatch). Pecah menjadi If bertingkat.' }],
      wrongs: [{ code: 'Option Explicit\n\nSub PeriksaData()\n    Dim baris As Long, akhir As Long, bermasalah As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For baris = 2 To akhir\n        If IsNumeric(Cells(baris, 3).Value) And Cells(baris, 3).Value > 0 Then\n            Cells(baris, 5).Value = "OK"\n        Else\n            Cells(baris, 5).Value = "Cek data"\n            bermasalah = bermasalah + 1\n        End If\n    Next baris\n    MsgBox "Baris bermasalah: " & bermasalah\nEnd Sub', tip: 'and-tanpa-shortcircuit' }],
      quiz: { q: 'Mengapa If IsNumeric(x) And x > 0 bisa error bila x = "dua"?', options: ['IsNumeric salah ketik', 'VBA tetap menghitung x > 0 padahal x teks', 'And hanya untuk teks', 'x > 0 selalu benar'], answer: 1, why: 'VBA tidak short-circuit: x > 0 tetap dihitung dan memicu Type mismatch.' },
      data: (rng, vis) => {
        const bad = ['n/a', 'dua', -3, 0];
        const n = vis ? 8 : between(rng, 5, 10);
        const rows = [['Kode', 'Nama', 'Jumlah', 'Harga', 'Status']];
        for (let i = 0; i < n; i++) {
          let q = between(rng, 1, 40); let p = between(rng, 2, 90) * 5000;
          if (vis) { q = [5, 'dua', 12, 'n/a', 7, -3, 9, 4][i]; p = [25000, 15000, 0, 40000, 55000, 30000, 12500, 99000][i]; } else {
            if (rng() < 0.3) q = pick(rng, bad);
            if (rng() < 0.2) p = pick(rng, [0, -5000, 'gratis']);
          }
          rows.push([`BRG-${String(i + 1).padStart(3, '0')}`, `Barang ${i + 1}`, q, p]);
        }
        return { sheets: { Data: rows } };
      },
      expect: (spec) => {
        const cells = {}; let bad = 0;
        spec.sheets.Data.slice(1).forEach((r, i) => {
          const ok = typeof r[2] === 'number' && typeof r[3] === 'number' && r[2] > 0 && r[3] > 0;
          cells[`Data!E${i + 2}`] = ok ? 'OK' : 'Cek data'; if (!ok) bad++;
        });
        return { cells, messages: [`Baris bermasalah: ${bad}`] };
      },
    },
    {
      id: 'kasus-format', level: 5, title: 'Kasus 5 — Merapikan laporan', topic: 'Format sel dari VBA', minutes: 12, caseStudy: true,
      learn: [
        ['p', 'Skenario: laporan harian harus selalu tampil seragam. VBA dapat mengatur format sel: .Font.Bold, .Interior.Color (warna isian), dan .NumberFormat. Warna dibuat dengan RGB(merah, hijau, biru) — masing-masing 0 sampai 255.'],
        ['code', 'Sub FormatContoh()\n    With Range("A1:F1")\n        .Font.Bold = True\n        .Interior.Color = RGB(221, 235, 247)\n    End With\n    Range("E2:E6").NumberFormat = "#,##0"\nEnd Sub', 'FormatContoh', 'With … End With menyingkat penulisan'],
        ['tip', 'Blok With mengurangi pengetikan ulang objek yang sama dan membuat makro lebih cepat dibaca.'],
      ],
      task: 'Buat RapikanLaporan: (1) baris judul A1:F1 dibuat tebal dengan warna isian RGB(221, 235, 247); (2) kolom E (baris data) diformat "#,##0"; (3) setiap baris data dengan Total ≥ 500000 diberi warna isian RGB(255, 235, 156) pada kolom A sampai F. Kolom E sudah berisi total.',
      entry: 'RapikanLaporan', starter: 'Option Explicit\n\nSub RapikanLaporan()\n    Dim baris As Long, akhir As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    \nEnd Sub',
      hints: ['Judul: Range("A1:F1").Font.Bold = True dan Range("A1:F1").Interior.Color = RGB(…).', 'Format angka dengan satu pernyataan: Range("E2:E" & akhir).NumberFormat = "#,##0".', 'Dalam loop: If Cells(baris, 5).Value >= 500000 Then Range(Cells(baris, 1), Cells(baris, 6)).Interior.Color = RGB(255, 235, 156)'],
      solution: 'Option Explicit\n\nSub RapikanLaporan()\n    Dim baris As Long, akhir As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    With Range("A1:F1")\n        .Font.Bold = True\n        .Interior.Color = RGB(221, 235, 247)\n    End With\n    Range("E2:E" & akhir).NumberFormat = "#,##0"\n    For baris = 2 To akhir\n        If Cells(baris, 5).Value >= 500000 Then\n            Range(Cells(baris, 1), Cells(baris, 6)).Interior.Color = RGB(255, 235, 156)\n        End If\n    Next baris\nEnd Sub',
      uses: [{ label: 'Memakai RGB', re: /\brgb\s*\(/i }],
      alts: ['Option Explicit\n\nSub RapikanLaporan()\n    Dim baris As Long, akhir As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    Range("A1:F1").Font.Bold = True\n    Range("A1:F1").Interior.Color = RGB(221, 235, 247)\n    Range("E2:E" & akhir).NumberFormat = "#,##0"\n    For baris = 2 To akhir\n        If Cells(baris, 5).Value >= 500000 Then\n            With Range(Cells(baris, 1), Cells(baris, 6))\n                .Interior.Color = RGB(255, 235, 156)\n            End With\n        End If\n    Next baris\nEnd Sub'],
      misconceptions: [{ id: 'tanpa-numberformat', re: /numberformat/i, missing: true, text: 'Format angka diatur lewat .NumberFormat, mis. Range("E2:E" & akhir).NumberFormat = "#,##0".' }],
      wrongs: [{ code: 'Option Explicit\n\nSub RapikanLaporan()\n    Dim baris As Long, akhir As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    Range("A1:F1").Font.Bold = True\n    Range("A1:F1").Interior.Color = RGB(221, 235, 247)\n    For baris = 2 To akhir\n        If Cells(baris, 5).Value >= 500000 Then Range(Cells(baris, 1), Cells(baris, 6)).Interior.Color = RGB(255, 235, 156)\n    Next baris\nEnd Sub', tip: 'tanpa-numberformat' }],
      quiz: { q: 'RGB(255, 0, 0) menghasilkan warna…', options: ['Merah', 'Hijau', 'Biru', 'Hitam'], answer: 0, why: 'Argumen urut merah, hijau, biru.' },
      data: (rng, vis) => sheetData(withTotals(vis ? CANON7 : tiered(rng, between(rng, 4, 8)))),
      expect: (spec) => {
        const fmt = {}; const head = rgb(221, 235, 247); const hi = rgb(255, 235, 156);
        ['A', 'B', 'C', 'D', 'E', 'F'].forEach((c) => { fmt[`Data!${c}1`] = { bold: true, fill: head }; });
        dataRows(spec).forEach((r, i) => {
          fmt[`Data!E${i + 2}`] = { numFmt: '#,##0', fill: r[4] >= 500000 ? hi : null };
          ['A', 'F'].forEach((c) => { fmt[`Data!${c}${i + 2}`] = { fill: r[4] >= 500000 ? hi : null }; });
        });
        return { cells: {}, fmt };
      },
    },
    {
      id: 'kasus-akhir', level: 5, title: 'Proyek akhir — Laporan penjualan lengkap', topic: 'Gabungan semua materi', minutes: 25, caseStudy: true,
      learn: [
        ['p', 'Proyek penutup: satu makro yang mengubah data mentah menjadi laporan siap kirim. Pecah masalah besar menjadi bagian kecil: Function untuk komisi, Sub utama untuk perulangan dan ringkasan.'],
        ['p', 'Kerjakan bertahap dan uji tiap bagian dengan tombol "Jalankan". Setelah yakin, tekan "Periksa jawaban" — hasil dinilai per butir persyaratan.'],
        ['list', ['Total (E) = Jumlah × Harga Satuan, untuk semua baris data', 'Status (F): "Target tercapai" bila total ≥ 500000, selain itu "Perlu ditingkatkan"', 'Komisi (G) dari Function Komisi(total): ≥ 1.000.000 → 5%; ≥ 500.000 → 2%; selain itu 0', 'Baris jumlah di bawah data: E = jumlah total, G = jumlah komisi', 'Pesan akhir: Penjualan: <jumlah total> | Target tercapai: <k> dari <n> baris']],
        ['tip', 'Gunakan Function Komisi yang Anda tulis sendiri, dan variabel penampung untuk jumlah total, jumlah komisi, serta penghitung target tercapai.'],
      ],
      task: 'Buat Sub LaporanPenjualan dan Function Komisi(total As Double) As Double sesuai lima persyaratan di atas.',
      entry: 'LaporanPenjualan',
      starter: 'Option Explicit\n\nFunction Komisi(total As Double) As Double\n    \nEnd Function\n\nSub LaporanPenjualan()\n    Dim baris As Long, akhir As Long\n    Dim jumlahTotal As Double, jumlahKomisi As Double, tercapai As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    \nEnd Sub',
      hints: ['Mulai dari Function Komisi (If/ElseIf), lalu loop utama yang mengisi E, F, dan G di setiap baris.', 'Di dalam loop: tambah jumlahTotal, jumlahKomisi, dan tercapai (bila total ≥ 500000).', 'Setelah loop: Cells(akhir + 1, 5).Value = jumlahTotal; Cells(akhir + 1, 7).Value = jumlahKomisi; MsgBox "Penjualan: " & jumlahTotal & " | Target tercapai: " & tercapai & " dari " & (akhir - 1) & " baris"'],
      solution: 'Option Explicit\n\nFunction Komisi(total As Double) As Double\n    If total >= 1000000 Then\n        Komisi = total * 0.05\n    ElseIf total >= 500000 Then\n        Komisi = total * 0.02\n    Else\n        Komisi = 0\n    End If\nEnd Function\n\nSub LaporanPenjualan()\n    Dim baris As Long, akhir As Long\n    Dim jumlahTotal As Double, jumlahKomisi As Double, tercapai As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For baris = 2 To akhir\n        Cells(baris, 5).Value = Cells(baris, 3).Value * Cells(baris, 4).Value\n        If Cells(baris, 5).Value >= 500000 Then\n            Cells(baris, 6).Value = "Target tercapai"\n            tercapai = tercapai + 1\n        Else\n            Cells(baris, 6).Value = "Perlu ditingkatkan"\n        End If\n        Cells(baris, 7).Value = Komisi(Cells(baris, 5).Value)\n        jumlahTotal = jumlahTotal + Cells(baris, 5).Value\n        jumlahKomisi = jumlahKomisi + Cells(baris, 7).Value\n    Next baris\n    Cells(akhir + 1, 5).Value = jumlahTotal\n    Cells(akhir + 1, 7).Value = jumlahKomisi\n    MsgBox "Penjualan: " & jumlahTotal & " | Target tercapai: " & tercapai & " dari " & (akhir - 1) & " baris"\nEnd Sub',
      uses: [{ label: 'Memakai Function Komisi', re: /\bfunction\s+komisi\b/i }, { label: 'Memakai perulangan', re: /\b(for|do)\b/i }],
      alts: ['Option Explicit\n\nFunction Komisi(total As Double) As Double\n    If total >= 1000000 Then\n        Komisi = total * 0.05\n    ElseIf total >= 500000 Then\n        Komisi = total * 0.02\n    End If\nEnd Function\n\nSub LaporanPenjualan()\n    Dim baris As Long, akhir As Long, tercapai As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For baris = 2 To akhir\n        Cells(baris, 5).Value = Cells(baris, 3).Value * Cells(baris, 4).Value\n        Cells(baris, 7).Value = Komisi(Cells(baris, 5).Value)\n        If Cells(baris, 5).Value >= 500000 Then\n            Cells(baris, 6).Value = "Target tercapai"\n            tercapai = tercapai + 1\n        Else\n            Cells(baris, 6).Value = "Perlu ditingkatkan"\n        End If\n    Next baris\n    Cells(akhir + 1, 5).Value = Application.WorksheetFunction.Sum(Range("E2:E" & akhir))\n    Cells(akhir + 1, 7).Value = Application.WorksheetFunction.Sum(Range("G2:G" & akhir))\n    MsgBox "Penjualan: " & Cells(akhir + 1, 5).Value & " | Target tercapai: " & tercapai & " dari " & (akhir - 1) & " baris"\nEnd Sub'],
      misconceptions: [{ id: 'mulai-baris-1', re: /for\s+\w+\s*=\s*1\s+to/i, text: 'Baris 1 adalah judul kolom. Mulai perulangan dari baris 2.' }],
      wrongs: [{ code: 'Option Explicit\n\nFunction Komisi(total As Double) As Double\n    If total >= 1000000 Then\n        Komisi = total * 0.05\n    ElseIf total >= 500000 Then\n        Komisi = total * 0.02\n    End If\nEnd Function\n\nSub LaporanPenjualan()\n    Dim baris As Long, akhir As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For baris = 1 To akhir\n        Cells(baris, 5).Value = Cells(baris, 3).Value * Cells(baris, 4).Value\n    Next baris\nEnd Sub', tip: 'mulai-baris-1' }],
      quiz: { q: 'Mengapa komisi dibuat sebagai Function terpisah?', options: ['Agar aturan komisi dapat diubah dan diuji di satu tempat', 'Karena Sub tidak boleh menghitung', 'Agar kode lebih panjang', 'Agar tidak perlu If'], answer: 0, why: 'Aturan bisnis yang terpisah lebih mudah diubah, diuji, dan dipakai ulang.' },
      data: (rng, vis) => sheetData(vis ? CANON7 : tiered(rng, between(rng, 4, 9))),
      expect: (spec) => {
        const rows = dataRows(spec); const n = rows.length; let jt = 0; let jk = 0; let tc = 0;
        const g1 = { label: 'Kolom Total (E) benar', cells: {} }; const g2 = { label: 'Kolom Status (F) benar', cells: {} };
        const g3 = { label: 'Kolom Komisi (G) benar', cells: {} }; const g4 = { label: 'Baris jumlah di bawah data benar', cells: {} };
        rows.forEach((r, i) => {
          const t = total(r); jt += t; jk += komisiOf(t); if (t >= 500000) tc++;
          g1.cells[`Data!E${i + 2}`] = t; g2.cells[`Data!F${i + 2}`] = t >= 500000 ? 'Target tercapai' : 'Perlu ditingkatkan'; g3.cells[`Data!G${i + 2}`] = komisiOf(t);
        });
        g4.cells[`Data!E${n + 2}`] = jt; g4.cells[`Data!G${n + 2}`] = jk;
        return { groups: [g1, g2, g3, g4], messages: [`Penjualan: ${jt} | Target tercapai: ${tc} dari ${n} baris`], messagesLabel: 'Pesan ringkasan akhir benar' };
      },
    },
  ]);
})(typeof globalThis !== 'undefined' ? globalThis : this);
