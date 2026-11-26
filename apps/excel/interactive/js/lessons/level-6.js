/* lessons/level-6.js — Level 6 Lanjutan: tanggal, larik 2D, kinerja, parsing teks, galat, Dictionary, konsolidasi. */
(function (g) {
  'use strict';
  const { pick, between } = g.VBALessons.helpers;
  const S = g.VBASheet;
  const iso = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const ser = (isoStr) => S.parseDateText(isoStr);
  const randIso = (rng, y, m1, m2) => iso(y, between(rng, m1, m2), between(rng, 1, 28));

  g.VBALessons.register([
    {
      id: 'tanggal', level: 6, title: 'Tanggal dan jatuh tempo', topic: 'Date, DateAdd, DateDiff', minutes: 15,
      learn: [
        ['p', 'VBA punya tipe Date. Tanggal di sel yang berformat tanggal terbaca sebagai Date, dan dapat ditambah/dikurangi angka (hari). Date − Date menghasilkan selisih hari. Fungsi penting: DateSerial(tahun, bulan, hari), DateAdd(interval, n, tanggal), DateDiff(interval, tgl1, tgl2), Year/Month/Day, dan Format(tanggal, "dd/mm/yyyy").'],
        ['code', 'Sub CobaTanggal()\n    Dim d As Date\n    d = Cells(2, 2).Value\n    Cells(2, 8).Value = d + 30\n    Cells(3, 8).Value = DateAdd("m", 1, d)\n    Cells(4, 8).Value = DateDiff("d", d, DateSerial(2026, 12, 31))\nEnd Sub', 'CobaTanggal', 'Tiga cara menghitung tanggal'],
        ['p', 'Format tampilan tanggal mengikuti pengaturan regional. Simulator memakai gaya Indonesia (dd/mm/yyyy, nama bulan Indonesia).'],
        ['warn', 'DateAdd("m", 1, 31 Januari) menghasilkan 28 Februari (atau 29): VBA menyesuaikan ke akhir bulan, bukan melompat ke Maret.'],
      ],
      task: 'Lembar "Faktur" berisi Tanggal (kolom B) dan Termin dalam hari (kolom C). Buat HitungJatuhTempo: isi Jatuh Tempo (kolom D) = Tanggal + Termin, dan tulis di kolom E "Lewat" bila jatuh tempo sebelum tanggal acuan di sel H1, selain itu "Belum". Tepat pada tanggal acuan masih "Belum".',
      entry: 'HitungJatuhTempo', starter: 'Option Explicit\n\nSub HitungJatuhTempo()\n    Dim i As Long, akhir As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    \nEnd Sub',
      hints: ['Cells(i, 2).Value bertipe Date; menambahkan angka hari langsung bekerja: Cells(i, 2).Value + Cells(i, 3).Value.', 'Bandingkan hasil jatuh tempo dengan Range("H1").Value memakai operator <. Jangan pakai <= karena tepat pada acuan masih "Belum".', 'Cells(i, 4).Value = Cells(i, 2).Value + Cells(i, 3).Value → If Cells(i, 4).Value < Range("H1").Value Then "Lewat" Else "Belum"'],
      solution: 'Option Explicit\n\nSub HitungJatuhTempo()\n    Dim i As Long, akhir As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For i = 2 To akhir\n        Cells(i, 4).Value = Cells(i, 2).Value + Cells(i, 3).Value\n        If Cells(i, 4).Value < Range("H1").Value Then\n            Cells(i, 5).Value = "Lewat"\n        Else\n            Cells(i, 5).Value = "Belum"\n        End If\n    Next i\nEnd Sub',
      alts: ['Option Explicit\n\nSub HitungJatuhTempo()\n    Dim i As Long, akhir As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For i = 2 To akhir\n        Cells(i, 4).Value = DateAdd("d", Cells(i, 3).Value, Cells(i, 2).Value)\n        Cells(i, 5).Value = IIf(DateDiff("d", Range("H1").Value, Cells(i, 4).Value) < 0, "Lewat", "Belum")\n    Next i\nEnd Sub'],
      misconceptions: [{ id: 'sama-dengan-lewat', re: /<=\s*range\s*\(""\)/i, text: 'Tepat pada tanggal acuan belum dianggap lewat. Pakai < (kurang dari), bukan <=.' }],
      wrongs: [{ code: 'Option Explicit\n\nSub HitungJatuhTempo()\n    Dim i As Long, akhir As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For i = 2 To akhir\n        Cells(i, 4).Value = Cells(i, 2).Value + Cells(i, 3).Value\n        If Cells(i, 4).Value <= Range("H1").Value Then\n            Cells(i, 5).Value = "Lewat"\n        Else\n            Cells(i, 5).Value = "Belum"\n        End If\n    Next i\nEnd Sub', tip: 'sama-dengan-lewat' }],
      quiz: { q: 'DateAdd("m", 1, 31 Januari 2026) menghasilkan…', options: ['3 Maret 2026', '28 Februari 2026', '1 Februari 2026', 'Error'], answer: 1, why: 'Bulan ditambah satu lalu hari disesuaikan ke akhir bulan (28 Februari 2026).' },
      data: (rng, vis) => {
        const n = vis ? 5 : between(rng, 4, 7); const rows = [['No Faktur', 'Tanggal', 'Termin (hari)', 'Jatuh Tempo', 'Status', null, null, { date: '2026-06-30' }]];
        const termins = [14, 30, 45, 60];
        const fixed = [['2026-01-15', 30], ['2026-05-01', 60], ['2026-06-30', 0], ['2026-06-01', 29], ['2026-06-01', 30]];
        for (let i = 0; i < n; i++) { const [d, t] = vis ? fixed[i] : [randIso(rng, 2026, 1, 6), pick(rng, termins)]; rows.push([`F-${100 + i}`, { date: d }, t, null, null]); }
        if (!vis) rows[1][1] = { date: '2026-05-31' }, rows[1][2] = 30; // jatuh tempo tepat 30/06 (batas)
        return { sheets: { Faktur: rows }, active: 'Faktur' };
      },
      expect: (spec) => {
        const rows = spec.sheets.Faktur; const acuan = ser(rows[0][7].date); const cells = {};
        rows.slice(1).forEach((r, i) => { const jt = ser(r[1].date) + r[2]; cells[`Faktur!D${i + 2}`] = jt; cells[`Faktur!E${i + 2}`] = jt < acuan ? 'Lewat' : 'Belum'; });
        return { cells };
      },
    },
    {
      id: 'matriks', level: 6, title: 'Matriks: larik dua dimensi', topic: 'Larik 2D, UBound(v, 2)', minutes: 15,
      learn: [
        ['p', 'Membaca satu blok sel sekaligus ke variabel Variant menghasilkan larik 2D berindeks mulai 1: v(baris, kolom). UBound(v, 1) = jumlah baris, UBound(v, 2) = jumlah kolom. Ini jauh lebih cepat daripada membaca sel satu per satu pada data besar.'],
        ['code', 'Sub CobaMatriks()\n    Dim v As Variant\n    v = Range("B2:D3").Value\n    Cells(2, 8).Value = v(1, 1) + v(2, 3)\n    Cells(3, 8).Value = UBound(v, 1) & " x " & UBound(v, 2)\nEnd Sub', 'CobaMatriks', 'Blok 2 baris × 3 kolom'],
        ['warn', 'Range("B2:B2").Value (satu sel) menghasilkan nilai biasa, bukan larik — UBound akan error. Pastikan blok minimal dua sel.'],
      ],
      task: 'Lembar "Skor" berisi nilai 4 cabang (baris 2–5) × 3 kuartal (kolom B–D). Buat RingkasMatriks: baca B2:D5 ke larik Variant lalu (1) tulis total tiap cabang di kolom E, dan (2) tulis nilai tertinggi tiap kuartal di baris 6 (B6:D6).',
      entry: 'RingkasMatriks', starter: 'Option Explicit\n\nSub RingkasMatriks()\n    Dim v As Variant, i As Long, j As Long\n    v = Range("B2:D5").Value\n    \nEnd Sub',
      hints: ['Perulangan bersarang: i untuk baris 1..UBound(v, 1), j untuk kolom 1..UBound(v, 2).', 'Total baris i ditulis ke Cells(i + 1, 5); nilai tertinggi kolom j ke Cells(6, j + 1). Kumpulkan dulu di variabel penampung.', 'Untuk setiap baris: total = 0 → For j … total = total + v(i, j) → Cells(i + 1, 5).Value = total. Terpisah: loop kolom untuk mencari maksimum.'],
      solution: 'Option Explicit\n\nSub RingkasMatriks()\n    Dim v As Variant, i As Long, j As Long\n    Dim total As Double, maks As Double\n    v = Range("B2:D5").Value\n    For i = 1 To UBound(v, 1)\n        total = 0\n        For j = 1 To UBound(v, 2)\n            total = total + v(i, j)\n        Next j\n        Cells(i + 1, 5).Value = total\n    Next i\n    For j = 1 To UBound(v, 2)\n        maks = v(1, j)\n        For i = 2 To UBound(v, 1)\n            If v(i, j) > maks Then maks = v(i, j)\n        Next i\n        Cells(6, j + 1).Value = maks\n    Next j\nEnd Sub',
      alts: ['Option Explicit\n\nSub RingkasMatriks()\n    Dim v As Variant, i As Long, j As Long\n    v = Range("B2:D5").Value\n    For i = 1 To 4\n        Cells(i + 1, 5).Value = v(i, 1) + v(i, 2) + v(i, 3)\n    Next i\n    For j = 1 To 3\n        Cells(6, j + 1).Value = Application.WorksheetFunction.Max(Range(Cells(2, j + 1), Cells(5, j + 1)))\n    Next j\nEnd Sub'],
      misconceptions: [{ id: 'indeks-nol', re: /for\s+\w+\s*=\s*0\s+to/i, text: 'Larik hasil Range.Value berindeks mulai 1, bukan 0: v(1, 1) adalah sel pertama.' }],
      wrongs: [{ code: 'Option Explicit\n\nSub RingkasMatriks()\n    Dim v As Variant, i As Long, j As Long, total As Double\n    v = Range("B2:D5").Value\n    For i = 0 To 3\n        total = 0\n        For j = 0 To 2\n            total = total + v(i, j)\n        Next j\n        Cells(i + 2, 5).Value = total\n    Next i\nEnd Sub', tip: 'indeks-nol' }],
      quiz: { q: 'Jika v = Range("A1:C4").Value, berapa UBound(v, 1) dan UBound(v, 2)?', options: ['3 dan 4', '4 dan 3', '4 dan 4', '3 dan 3'], answer: 1, why: 'Dimensi pertama = baris (4), dimensi kedua = kolom (3).' },
      data: (rng, vis) => {
        const rows = [['Cabang', 'K1', 'K2', 'K3', 'Total']];
        const fixed = [[10, 20, 30], [5, 40, 15], [25, 25, 25], [8, 12, 60]];
        for (let i = 0; i < 4; i++) rows.push([`Cabang ${String.fromCharCode(65 + i)}`].concat(vis ? fixed[i] : [between(rng, 1, 99), between(rng, 1, 99), between(rng, 1, 99)]));
        return { sheets: { Skor: rows }, active: 'Skor' };
      },
      expect: (spec) => {
        const body = spec.sheets.Skor.slice(1); const cells = {};
        body.forEach((r, i) => { cells[`Skor!E${i + 2}`] = r[1] + r[2] + r[3]; });
        ['B', 'C', 'D'].forEach((c, j) => { cells[`Skor!${c}6`] = Math.max(...body.map((r) => r[j + 1])); });
        return { cells };
      },
    },
    {
      id: 'larik-kinerja', level: 6, title: 'Baca sekali, tulis sekali (kinerja)', topic: 'Range ↔ larik', minutes: 12,
      learn: [
        ['p', 'Setiap akses sel dari VBA memakan waktu. Pada ribuan baris, pola tercepat adalah: baca blok ke larik → olah di memori → tulis kembali satu blok. Pada kode ini kita menulis larik 2D ke rentang dengan ukuran yang persis sama.'],
        ['code', 'Sub CobaKinerja()\n    Dim v As Variant, i As Long\n    v = Range("B2:B4").Value\n    For i = 1 To UBound(v, 1)\n        v(i, 1) = v(i, 1) * 2\n    Next i\n    Range("H2:H4").Value = v\nEnd Sub', 'CobaKinerja', 'Larik dibaca, diolah, ditulis balik sekaligus'],
        ['tip', 'Matikan penyegaran layar saat makro besar berjalan di Excel asli: Application.ScreenUpdating = False (kembalikan ke True di akhir). Simulator menerimanya tetapi tidak memerlukannya.'],
        ['warn', 'Ukuran tujuan harus sama dengan ukuran larik. Untuk tujuan satu sel, gunakan Range(...).Resize(baris, kolom).'],
      ],
      task: 'Lembar "Kurs" berisi harga dalam USD di B2 sampai baris terakhir. Buat KonversiRupiah: baca B2:B(akhir) ke larik, hitung rupiah = USD × 16000 untuk tiap baris, lalu tulis seluruh hasil sekaligus ke C2:C(akhir) dalam satu pernyataan penugasan (bukan per sel).',
      entry: 'KonversiRupiah', starter: 'Option Explicit\n\nSub KonversiRupiah()\n    Dim akhir As Long, i As Long\n    Dim usd As Variant\n    Dim idr() As Double\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    \nEnd Sub',
      hints: ['Baca: usd = Range("B2:B" & akhir).Value. Hasilnya larik 2D n × 1.', 'Siapkan larik hasil: ReDim idr(1 To UBound(usd, 1), 1 To 1), isi di loop: idr(i, 1) = usd(i, 1) * 16000.', 'Tulis: Range("C2:C" & akhir).Value = idr — satu kali, di luar loop.'],
      solution: 'Option Explicit\n\nSub KonversiRupiah()\n    Dim akhir As Long, i As Long\n    Dim usd As Variant\n    Dim idr() As Double\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    usd = Range("B2:B" & akhir).Value\n    ReDim idr(1 To UBound(usd, 1), 1 To 1)\n    For i = 1 To UBound(usd, 1)\n        idr(i, 1) = usd(i, 1) * 16000\n    Next i\n    Range("C2:C" & akhir).Value = idr\nEnd Sub',
      alts: ['Option Explicit\n\nSub KonversiRupiah()\n    Dim akhir As Long, i As Long\n    Dim usd As Variant\n    Dim idr() As Variant\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    usd = Range("B2:B" & akhir).Value\n    ReDim idr(1 To akhir - 1, 1 To 1)\n    For i = 1 To akhir - 1\n        idr(i, 1) = usd(i, 1) * 16000\n    Next i\n    Range("C2:C" & akhir).Value = idr\nEnd Sub'],
      uses: [{ label: 'Membaca rentang ke larik (v = Range(…).Value)', re: /=\s*range\s*\([^\n]*\)\s*\.value\b/i }],
      forbid: [{ label: 'Menulis per sel di dalam loop (Cells(i, 3).Value = …)', re: /cells\s*\([^\n]*,\s*3\s*\)\s*\.value\s*=/i }],
      misconceptions: [{ id: 'per-sel', re: /cells\s*\([^\n]*,\s*3\s*\)\s*\.value\s*=/i, text: 'Tugas meminta penulisan sekaligus: kumpulkan hasil di larik lalu tulis satu kali dengan Range(...).Value = larik.' }],
      wrongs: [{ code: 'Option Explicit\n\nSub KonversiRupiah()\n    Dim akhir As Long, i As Long, usd As Variant\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    usd = Range("B2:B" & akhir).Value\n    For i = 1 To UBound(usd, 1)\n        Cells(i + 1, 3).Value = usd(i, 1) * 16000\n    Next i\nEnd Sub', tip: 'per-sel' }],
      quiz: { q: 'Mengapa membaca blok ke larik lalu menulis balik lebih cepat pada data besar?', options: ['Karena larik memakai tipe Double', 'Karena akses sel dari VBA mahal; larik mengurangi jumlahnya', 'Karena Excel mengunci lembar', 'Karena larik otomatis diurutkan'], answer: 1, why: 'Setiap akses sel melewati batas VBA↔Excel; membaca/menulis blok menggantikan ribuan akses dengan dua.' },
      data: (rng, vis) => { const n = vis ? 5 : between(rng, 3, 9); const rows = [['Produk', 'USD', 'IDR']]; for (let i = 0; i < n; i++) rows.push([`Item ${i + 1}`, vis ? [12, 40, 7, 150, 99][i] : between(rng, 1, 500), null]); return { sheets: { Kurs: rows }, active: 'Kurs' }; },
      expect: (spec) => ({ cells: Object.fromEntries(spec.sheets.Kurs.slice(1).map((r, i) => [`Kurs!C${i + 2}`, r[1] * 16000])) }),
    },
    {
      id: 'parsing-csv', level: 6, title: 'Memecah teks CSV', topic: 'Split, CDbl, Trim', minutes: 15,
      learn: [
        ['p', 'Data dari sistem lain sering datang sebagai satu kolom teks dengan pemisah, mis. "Ani;Jakarta;1.250.000". Split(teks, ";") memecahnya menjadi larik berindeks 0. Trim membuang spasi tepi, dan CDbl mengubah teks angka menjadi angka.'],
        ['code', 'Sub CobaSplit()\n    Dim p() As String\n    p = Split("Ani;Jakarta;1.250.000", ";")\n    Cells(2, 8).Value = p(0)\n    Cells(3, 8).Value = CDbl(p(2)) + 1\nEnd Sub', 'CobaSplit', 'Indeks larik hasil Split mulai dari 0'],
        ['warn', 'CDbl dan angka berformat mengikuti pengaturan regional Excel Anda. Pada pengaturan Indonesia titik berarti pemisah ribuan ("1.250.000" = 1250000); pada pengaturan Inggris hasilnya berbeda. Simulator memakai gaya Indonesia.'],
      ],
      task: 'Kolom A lembar "Mentah" berisi teks berpola "Nama;Kota;Jumlah" (Jumlah dengan titik ribuan). Buat PecahCsv: untuk tiap baris, tulis Nama ke kolom B, Kota ke kolom C, dan Jumlah sebagai angka (CDbl) ke kolom D.',
      entry: 'PecahCsv', starter: 'Option Explicit\n\nSub PecahCsv()\n    Dim i As Long, akhir As Long\n    Dim p() As String\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    \nEnd Sub',
      hints: ['Di dalam For: p = Split(Cells(i, 1).Value, ";").', 'p(0) = nama, p(1) = kota, p(2) = jumlah (teks).', 'Cells(i, 4).Value = CDbl(p(2)) — hasilnya angka sehingga bisa dijumlahkan.'],
      solution: 'Option Explicit\n\nSub PecahCsv()\n    Dim i As Long, akhir As Long\n    Dim p() As String\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For i = 2 To akhir\n        p = Split(Cells(i, 1).Value, ";")\n        Cells(i, 2).Value = Trim(p(0))\n        Cells(i, 3).Value = Trim(p(1))\n        Cells(i, 4).Value = CDbl(p(2))\n    Next i\nEnd Sub',
      alts: ['Option Explicit\n\nSub PecahCsv()\n    Dim i As Long, akhir As Long, p As Variant\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For i = 2 To akhir\n        p = Split(Cells(i, 1).Value, ";")\n        Cells(i, 2).Value = p(LBound(p))\n        Cells(i, 3).Value = p(LBound(p) + 1)\n        Cells(i, 4).Value = CDbl(p(UBound(p)))\n    Next i\nEnd Sub'],
      uses: [{ label: 'Memakai Split', re: /\bsplit\s*\(/i }],
      misconceptions: [{ id: 'jumlah-teks', re: /cells\s*\(\s*i\s*,\s*4\s*\)\s*\.value\s*=\s*p\s*\(\s*2\s*\)\s*$/im, text: 'p(2) masih berupa teks ("1.250.000"). Ubah ke angka dengan CDbl(p(2)) agar bisa dihitung.' }],
      wrongs: [{ code: 'Option Explicit\n\nSub PecahCsv()\n    Dim i As Long, akhir As Long\n    Dim p() As String\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For i = 2 To akhir\n        p = Split(Cells(i, 1).Value, ";")\n        Cells(i, 2).Value = p(0)\n        Cells(i, 3).Value = p(1)\n        Cells(i, 4).Value = p(2)\n    Next i\nEnd Sub', tip: 'jumlah-teks' }],
      quiz: { q: 'Jika p = Split("a;b;c", ";"), berapa UBound(p)?', options: ['3', '2', '1', '0'], answer: 1, why: 'Larik hasil Split berindeks 0: elemen p(0), p(1), p(2) → UBound = 2.' },
      data: (rng, vis) => {
        const names = ['Ani', 'Budi', 'Citra', 'Dedi', 'Eka', 'Fajar', 'Gita']; const cities = ['Jakarta', 'Bandung', 'Medan', 'Denpasar', 'Makassar'];
        const n = vis ? 4 : between(rng, 3, 7); const rows = [['Mentah', 'Nama', 'Kota', 'Jumlah']];
        const fixed = [['Ani', 'Jakarta', 1250000], ['Budi', 'Bandung', 750000], ['Citra', 'Medan', 50000], ['Dedi', 'Bali', 2300000]];
        const fmt = (v) => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
        for (let i = 0; i < n; i++) { const [a, b, c] = vis ? fixed[i] : [names[i], pick(rng, cities), between(rng, 1, 40) * 50000]; rows.push([`${a};${b};${fmt(c)}`]); }
        return { sheets: { Mentah: rows }, active: 'Mentah' };
      },
      expect: (spec) => {
        const cells = {};
        spec.sheets.Mentah.slice(1).forEach((r, i) => { const [a, b, c] = r[0].split(';'); cells[`Mentah!B${i + 2}`] = a; cells[`Mentah!C${i + 2}`] = b; cells[`Mentah!D${i + 2}`] = Number(c.replace(/\./g, '')); });
        return { cells };
      },
    },
    {
      id: 'galat', level: 6, title: 'Penanganan galat', topic: 'On Error GoTo, Err, Resume Next', minutes: 15,
      learn: [
        ['p', 'Tanpa penanganan, error menghentikan makro. Dengan On Error GoTo NamaLabel, VBA melompat ke label itu saat error terjadi. Err.Number berisi nomor error (11 = pembagian nol, 13 = Type mismatch) dan Err.Description berisi uraiannya. Resume Next melanjutkan dengan baris setelah yang gagal.'],
        ['code', 'Sub CobaGalat()\n    On Error GoTo Galat\n    Cells(2, 8).Value = 10 / 0\n    Cells(3, 8).Value = "lanjut"\n    Exit Sub\nGalat:\n    Cells(2, 8).Value = "Error " & Err.Number\n    Resume Next\nEnd Sub', 'CobaGalat', 'Tanpa Exit Sub, penangan galat ikut berjalan di akhir normal'],
        ['warn', 'Selalu tulis Exit Sub sebelum label penangan galat; kalau tidak, prosedur yang berhasil pun akan "jatuh" ke penangan.'],
        ['tip', 'Alternatif: On Error Resume Next lalu periksa Err.Number setelah baris berisiko, dan panggil Err.Clear sebelum baris berikutnya.'],
      ],
      task: 'Kolom A (pembilang) dan B (penyebut) berisi angka, sebagian bermasalah (nol atau teks). Buat BagiAman: tulis A / B ke kolom C. Bila baris itu menimbulkan error, tulis "Error " diikuti nomor error di kolom C baris tersebut, lalu lanjutkan ke baris berikutnya. Gunakan penanganan galat.',
      entry: 'BagiAman', starter: 'Option Explicit\n\nSub BagiAman()\n    Dim i As Long, akhir As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    \nEnd Sub',
      hints: ['Pasang On Error GoTo Galat sebelum loop, dan Exit Sub sebelum label Galat:.', 'Di blok Galat: tulis Cells(i, 3).Value = "Error " & Err.Number lalu Resume Next.', 'Loop: For i = 2 To akhir → Cells(i, 3).Value = Cells(i, 1).Value / Cells(i, 2).Value → Next i → Exit Sub → Galat: …'],
      solution: 'Option Explicit\n\nSub BagiAman()\n    Dim i As Long, akhir As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    On Error GoTo Galat\n    For i = 2 To akhir\n        Cells(i, 3).Value = Cells(i, 1).Value / Cells(i, 2).Value\n    Next i\n    Exit Sub\nGalat:\n    Cells(i, 3).Value = "Error " & Err.Number\n    Resume Next\nEnd Sub',
      alts: ['Option Explicit\n\nSub BagiAman()\n    Dim i As Long, akhir As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    On Error Resume Next\n    For i = 2 To akhir\n        Err.Clear\n        Cells(i, 3).Value = Cells(i, 1).Value / Cells(i, 2).Value\n        If Err.Number <> 0 Then Cells(i, 3).Value = "Error " & Err.Number\n    Next i\nEnd Sub'],
      uses: [{ label: 'Memakai penanganan galat (On Error)', re: /\bon\s+error\b/i }],
      misconceptions: [{ id: 'lupa-exit', re: /exit\s+sub/i, missing: true, text: 'Tulis Exit Sub sebelum label Galat: agar penangan galat tidak ikut berjalan ketika semuanya berhasil.' }],
      wrongs: [{ code: 'Option Explicit\n\nSub BagiAman()\n    Dim i As Long, akhir As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    On Error GoTo Galat\n    For i = 2 To akhir\n        Cells(i, 3).Value = Cells(i, 1).Value / Cells(i, 2).Value\n    Next i\nGalat:\n    Cells(i, 3).Value = "Error " & Err.Number\n    Resume Next\nEnd Sub', tip: 'lupa-exit' }],
      quiz: { q: 'Err.Number 11 berarti…', options: ['Type mismatch', 'Pembagian dengan nol', 'Subscript out of range', 'Overflow'], answer: 1, why: 'Run-time error 11 = Division by zero. (13 = Type mismatch, 9 = Subscript out of range, 6 = Overflow.)' },
      data: (rng, vis) => {
        const n = vis ? 6 : between(rng, 5, 8); const rows = [['Pembilang', 'Penyebut', 'Hasil']];
        const fixed = [[10, 2], [7, 0], [9, 3], [5, 'abc'], [8, 4], [1, 0]];
        for (let i = 0; i < n; i++) { if (vis) { rows.push(fixed[i].concat([null])); continue; } const k = rng(); rows.push([between(rng, 1, 90), k < 0.25 ? 0 : k < 0.4 ? 'n/a' : between(rng, 1, 9), null]); }
        if (!vis) { rows[2][1] = 0; rows[3][1] = 'n/a'; }
        return { sheets: { Data: rows }, active: 'Data' };
      },
      expect: (spec) => {
        const cells = {};
        spec.sheets.Data.slice(1).forEach((r, i) => { cells[`Data!C${i + 2}`] = typeof r[1] !== 'number' ? 'Error 13' : r[1] === 0 ? 'Error 11' : r[0] / r[1]; });
        return { cells };
      },
    },
    {
      id: 'dictionary', level: 6, title: 'Rekap dengan Dictionary', topic: 'Scripting.Dictionary', minutes: 15,
      learn: [
        ['p', 'Dictionary menyimpan pasangan kunci → nilai dan mengingat urutan kunci pertama kali muncul. Cocok untuk merekap per kategori tanpa daftar kategori yang disiapkan lebih dulu. Dibuat dengan CreateObject("Scripting.Dictionary").'],
        ['code', 'Sub CobaDictionary()\n    Dim d As Object, k As Variant, r As Long\n    Set d = CreateObject("Scripting.Dictionary")\n    d("ATK") = 5\n    d("ATK") = d("ATK") + 3\n    d.Add "Pulsa", 2\n    r = 2\n    For Each k In d.Keys\n        Cells(r, 8).Value = k\n        Cells(r, 9).Value = d(k)\n        r = r + 1\n    Next k\nEnd Sub', 'CobaDictionary', 'Kunci → nilai, urutan sesuai kemunculan'],
        ['warn', 'Membaca kunci yang belum ada (d("X")) justru MENAMBAHKAN kunci itu dengan nilai kosong. Periksa dengan d.Exists("X") bila perlu. Kunci Dictionary membedakan huruf besar/kecil secara bawaan.'],
      ],
      task: 'Kolom A lembar "Biaya" berisi kategori dan kolom B nilai. Buat RekapKategori: jumlahkan nilai per kategori dengan Dictionary, lalu tulis kategori ke kolom D dan jumlahnya ke kolom E mulai baris 2, berurutan menurut kemunculan pertama kategori.',
      entry: 'RekapKategori', starter: 'Option Explicit\n\nSub RekapKategori()\n    Dim d As Object, k As Variant\n    Dim i As Long, akhir As Long, r As Long\n    Set d = CreateObject("Scripting.Dictionary")\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    \nEnd Sub',
      hints: ['Di loop atas baris data: d(Cells(i, 1).Value) = d(Cells(i, 1).Value) + Cells(i, 2).Value.', 'Pembacaan kunci yang belum ada menghasilkan kosong, dan kosong + angka = angka, jadi tidak perlu Exists.', 'Setelah loop: r = 2 → For Each k In d.Keys → Cells(r, 4).Value = k → Cells(r, 5).Value = d(k) → r = r + 1 → Next k'],
      solution: 'Option Explicit\n\nSub RekapKategori()\n    Dim d As Object, k As Variant\n    Dim i As Long, akhir As Long, r As Long\n    Set d = CreateObject("Scripting.Dictionary")\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For i = 2 To akhir\n        d(Cells(i, 1).Value) = d(Cells(i, 1).Value) + Cells(i, 2).Value\n    Next i\n    r = 2\n    For Each k In d.Keys\n        Cells(r, 4).Value = k\n        Cells(r, 5).Value = d(k)\n        r = r + 1\n    Next k\nEnd Sub',
      alts: ['Option Explicit\n\nSub RekapKategori()\n    Dim d As Object, k As Variant\n    Dim i As Long, akhir As Long, r As Long\n    Set d = CreateObject("Scripting.Dictionary")\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For i = 2 To akhir\n        If d.Exists(Cells(i, 1).Value) Then\n            d(Cells(i, 1).Value) = d(Cells(i, 1).Value) + Cells(i, 2).Value\n        Else\n            d.Add Cells(i, 1).Value, Cells(i, 2).Value\n        End If\n    Next i\n    r = 2\n    For Each k In d.Keys\n        Cells(r, 4).Value = k\n        Cells(r, 5).Value = d(k)\n        r = r + 1\n    Next k\nEnd Sub'],
      uses: [{ label: 'Memakai Dictionary', re: /createobject\s*\(|new\s+scripting\.dictionary/i }],
      misconceptions: [{ id: 'add-duplikat', re: /d\.add\s+cells\s*\(\s*i\s*,\s*1\s*\)\.value\s*,\s*cells\s*\(\s*i\s*,\s*2\s*\)\.value\s*$/im, text: 'd.Add menimbulkan error 457 bila kunci sudah ada. Gunakan d(kunci) = d(kunci) + nilai, atau periksa dulu dengan d.Exists.' }],
      wrongs: [{ code: 'Option Explicit\n\nSub RekapKategori()\n    Dim d As Object, k As Variant\n    Dim i As Long, akhir As Long, r As Long\n    Set d = CreateObject("Scripting.Dictionary")\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For i = 2 To akhir\n        d.Add Cells(i, 1).Value, Cells(i, 2).Value\n    Next i\nEnd Sub', tip: 'add-duplikat' }],
      quiz: { q: 'Apa yang terjadi saat membaca d("Baru") untuk kunci yang belum ada?', options: ['Error 9', 'Mengembalikan Empty dan menambahkan kunci itu', 'Mengembalikan Nothing tanpa efek', 'Menghapus kunci lain'], answer: 1, why: 'Properti Item pada Dictionary menambahkan kunci baru bernilai Empty bila belum ada.' },
      data: (rng, vis) => {
        const cats = ['ATK', 'Transport', 'Konsumsi', 'Pulsa']; const rows = [['Kategori', 'Nilai']];
        const fixed = [['ATK', 50000], ['Transport', 120000], ['ATK', 25000], ['Konsumsi', 80000], ['Transport', 30000], ['Pulsa', 100000]];
        const n = vis ? 6 : between(rng, 6, 12);
        for (let i = 0; i < n; i++) rows.push(vis ? fixed[i] : [pick(rng, cats), between(rng, 1, 40) * 5000]);
        return { sheets: { Biaya: rows }, active: 'Biaya' };
      },
      expect: (spec) => {
        const order = []; const sums = {};
        spec.sheets.Biaya.slice(1).forEach((r) => { if (!(r[0] in sums)) { order.push(r[0]); sums[r[0]] = 0; } sums[r[0]] += r[1]; });
        const cells = {}; order.forEach((k, i) => { cells[`Biaya!D${i + 2}`] = k; cells[`Biaya!E${i + 2}`] = sums[k]; });
        return { cells };
      },
    },
    {
      id: 'konsolidasi-cabang', level: 6, title: 'Menggabungkan banyak lembar', topic: 'For Each ws In Worksheets', minutes: 15,
      learn: [
        ['p', 'Untuk menggabungkan data dari banyak lembar yang strukturnya sama, lakukan perulangan For Each ws In Worksheets. ws.Name memberi nama lembar, dan ws.Cells(...) mengakses sel di lembar itu.'],
        ['code', 'Sub CobaKeliling()\n    Dim ws As Worksheet, n As Long\n    For Each ws In Worksheets\n        n = n + 1\n        Cells(n + 1, 8).Value = ws.Name\n    Next ws\nEnd Sub', 'CobaKeliling', 'Mendaftar nama semua lembar'],
        ['tip', 'Lewati lembar hasil dengan If ws.Name <> "Gabungan" Then … agar tidak menjumlahkan dirinya sendiri.'],
      ],
      task: 'Lembar "Gabungan" berisi daftar produk di A2:A4. Lembar cabang ("Cab-A", "Cab-B", "Cab-C") berisi jumlah terjual per produk di B2:B4 (urutan produk sama). Buat Gabungkan: isi Gabungan!B2:B4 dengan jumlah dari semua lembar cabang, dengan perulangan atas seluruh lembar (jangan menulis nama cabang satu per satu).',
      entry: 'Gabungkan', starter: 'Option Explicit\n\nSub Gabungkan()\n    Dim ws As Worksheet, i As Long\n    \nEnd Sub',
      hints: ['For Each ws In Worksheets, lalu lewati lembar "Gabungan".', 'Untuk setiap baris produk i (2 sampai 4): Worksheets("Gabungan").Cells(i, 2).Value bertambah ws.Cells(i, 2).Value.', 'Bagian dalam: If ws.Name <> "Gabungan" Then For i = 2 To 4 → Worksheets("Gabungan").Cells(i, 2).Value = Worksheets("Gabungan").Cells(i, 2).Value + ws.Cells(i, 2).Value → Next i'],
      solution: 'Option Explicit\n\nSub Gabungkan()\n    Dim ws As Worksheet, i As Long\n    For Each ws In Worksheets\n        If ws.Name <> "Gabungan" Then\n            For i = 2 To 4\n                Worksheets("Gabungan").Cells(i, 2).Value = Worksheets("Gabungan").Cells(i, 2).Value + ws.Cells(i, 2).Value\n            Next i\n        End If\n    Next ws\nEnd Sub',
      alts: ['Option Explicit\n\nSub Gabungkan()\n    Dim ws As Worksheet, i As Long, t As Double\n    For i = 2 To 4\n        t = 0\n        For Each ws In Worksheets\n            If ws.Name <> "Gabungan" Then t = t + ws.Cells(i, 2).Value\n        Next ws\n        Worksheets("Gabungan").Cells(i, 2).Value = t\n    Next i\nEnd Sub'],
      uses: [{ label: 'Memakai For Each … In Worksheets', re: /for\s+each\s+\w+\s+in\s+(worksheets|sheets)\b/i }],
      misconceptions: [{ id: 'termasuk-gabungan', re: /<>\s*""/i, missing: true, text: 'Lewati lembar hasil (If ws.Name <> "Gabungan" Then …); kalau tidak, nilai lembar itu ikut dijumlahkan.' }],
      wrongs: [{ code: 'Option Explicit\n\nSub Gabungkan()\n    Dim ws As Worksheet, i As Long\n    For Each ws In Worksheets\n        For i = 2 To 4\n            Worksheets("Gabungan").Cells(i, 2).Value = Worksheets("Gabungan").Cells(i, 2).Value + ws.Cells(i, 2).Value\n        Next i\n    Next ws\nEnd Sub', tip: 'termasuk-gabungan' }],
      quiz: { q: 'Apa isi ws.Name pada For Each ws In Worksheets?', options: ['Nomor lembar', 'Nama lembar yang sedang diproses', 'Nama buku kerja', 'Alamat sel aktif'], answer: 1, why: 'ws adalah objek Worksheet; .Name berisi namanya.' },
      data: (rng, vis) => {
        const prod = ['Kopi', 'Teh', 'Gula']; const sheets = {};
        ['Cab-A', 'Cab-B', 'Cab-C'].forEach((c, k) => { sheets[c] = [['Produk', 'Terjual']].concat(prod.map((p, i) => [p, vis ? (k + 1) * (i + 2) * 10 : between(rng, 5, 90)])); });
        sheets.Gabungan = [['Produk', 'Total']].concat(prod.map((p) => [p, null]));
        return { sheets, active: 'Gabungan' };
      },
      expect: (spec) => ({ cells: Object.fromEntries([0, 1, 2].map((i) => [`Gabungan!B${i + 2}`, ['Cab-A', 'Cab-B', 'Cab-C'].reduce((s, c) => s + spec.sheets[c][i + 1][1], 0)])) }),
    },
  ]);
})(typeof globalThis !== 'undefined' ? globalThis : this);
