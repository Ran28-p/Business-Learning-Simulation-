/* lessons/level-7.js — Level 7 Kasus Pajak & Akuntansi. Tarif/batas peraturan hanya sebagai PARAMETER latihan dan ditandai `regulasi`
 * (status belum-ditinjau/ilustrasi) sampai ditinjau ahli. Jangan mengubah status ke "ditinjau" tanpa peninjau + tanggal (dijaga oleh guard). */
(function (g) {
  'use strict';
  const { pick, between, pph } = g.VBALessons.helpers;
  const S = g.VBASheet;
  const iso = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const ser = (s2) => S.parseDateText(s2);

  const PPH_FN = 'Function HitungPPh(pkp As Double) As Double\n    If pkp <= 0 Then\n        HitungPPh = 0\n    ElseIf pkp <= 60000000 Then\n        HitungPPh = pkp * 0.05\n    ElseIf pkp <= 250000000 Then\n        HitungPPh = 3000000 + (pkp - 60000000) * 0.15\n    ElseIf pkp <= 500000000 Then\n        HitungPPh = 31500000 + (pkp - 250000000) * 0.25\n    ElseIf pkp <= 5000000000# Then\n        HitungPPh = 94000000 + (pkp - 500000000) * 0.3\n    Else\n        HitungPPh = 1444000000 + (pkp - 5000000000#) * 0.35\n    End If\nEnd Function';
  const pphDesember = (neto, ptkp, janNov) => { let pkp = Math.max(0, neto - ptkp); pkp = Math.floor(pkp / 1000) * 1000; return pph(pkp) - janNov; };

  const FIFO_SOL = 'Option Explicit\n\nSub HitungFifo()\n    Dim qty(1 To 50) As Double, harga(1 To 50) As Double\n    Dim n As Long, awal As Long, i As Long, k As Long, akhir As Long\n    Dim butuh As Double, ambil As Double, hpp As Double, sisaQty As Double, nilai As Double\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    awal = 1\n    For i = 2 To akhir\n        If Cells(i, 1).Value = "Masuk" Then\n            n = n + 1\n            qty(n) = Cells(i, 2).Value\n            harga(n) = Cells(i, 3).Value\n        Else\n            butuh = Cells(i, 2).Value\n            Do While butuh > 0\n                ambil = qty(awal)\n                If ambil > butuh Then ambil = butuh\n                hpp = hpp + ambil * harga(awal)\n                qty(awal) = qty(awal) - ambil\n                butuh = butuh - ambil\n                If qty(awal) = 0 Then awal = awal + 1\n            Loop\n        End If\n    Next i\n    For k = awal To n\n        sisaQty = sisaQty + qty(k)\n        nilai = nilai + qty(k) * harga(k)\n    Next k\n    Worksheets("Hasil").Range("B1").Value = hpp\n    Worksheets("Hasil").Range("B2").Value = sisaQty\n    Worksheets("Hasil").Range("B3").Value = nilai\nEnd Sub';

  function genMutasi(rng, vis) {
    if (vis) return [['Tipe', 'Qty', 'Harga'], ['Masuk', 100, 10000], ['Masuk', 50, 12000], ['Keluar', 120, null], ['Masuk', 30, 11000], ['Keluar', 40, null]];
    const rows = [['Tipe', 'Qty', 'Harga']]; let stock = 0; let keluar = 0; const n = between(rng, 6, 9);
    for (let i = 0; i < n; i++) {
      if (i === 0 || !(stock > 20 && rng() < 0.45)) { const q = between(rng, 2, 10) * 10; rows.push(['Masuk', q, between(rng, 10, 50) * 100]); stock += q; } else { const q = 5 * between(rng, 1, Math.floor(stock / 5)); rows.push(['Keluar', q, null]); stock -= q; keluar++; }
    }
    while (keluar < 2) { const q = 5 * Math.max(1, Math.floor(stock / 10)); rows.push(['Keluar', q, null]); stock -= q; keluar++; }
    return rows;
  }
  function fifo(rows) {
    const lots = []; let hpp = 0;
    rows.slice(1).forEach((r) => {
      if (r[0] === 'Masuk') lots.push({ q: r[1], h: r[2] }); else { let need = r[1]; while (need > 0) { const l = lots[0]; const take = Math.min(l.q, need); hpp += take * l.h; l.q -= take; need -= take; if (l.q === 0) lots.shift(); } }
    });
    return { hpp, qty: lots.reduce((s, l) => s + l.q, 0), nilai: lots.reduce((s, l) => s + l.q * l.h, 0) };
  }

  g.VBALessons.register([
    {
      id: 'penyusutan', level: 7, title: 'Penyusutan aset tetap', topic: 'Garis lurus & saldo menurun', minutes: 15, caseStudy: true,
      learn: [
        ['p', 'Dua metode umum penyusutan: garis lurus = (Harga perolehan − Nilai residu) ÷ Umur manfaat, dan saldo menurun ganda = Nilai buku × (2 ÷ Umur). Pada tahun pertama, nilai buku awal = harga perolehan.'],
        ['code', 'Sub ContohPenyusutan()\n    Dim harga As Double, umur As Long\n    harga = Cells(2, 2).Value\n    umur = Cells(2, 4).Value\n    Cells(2, 8).Value = harga * (2 / umur)\nEnd Sub', 'ContohPenyusutan', 'Beban tahun pertama metode saldo menurun ganda'],
        ['warn', 'Latihan ini membahas metode perhitungan akuntansi secara umum. Ketentuan penyusutan fiskal (kelompok harta, tarif, dan metode yang diizinkan) berbeda dan tidak dibahas di sini.'],
      ],
      task: 'Lembar "Aset" berisi Harga Perolehan (B), Nilai Residu (C), dan Umur dalam tahun (D). Buat HitungPenyusutan: isi E = penyusutan garis lurus per tahun; F = beban penyusutan tahun pertama saldo menurun ganda; G = nilai buku akhir tahun pertama (Harga − F). Lalu tampilkan: Total penyusutan garis lurus per tahun: <jumlah kolom E>',
      entry: 'HitungPenyusutan', starter: 'Option Explicit\n\nSub HitungPenyusutan()\n    Dim i As Long, akhir As Long, total As Double\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    \nEnd Sub',
      hints: ['Garis lurus: (B − C) / D. Saldo menurun ganda tahun 1: B × (2 / D). Nilai buku akhir: B − F.', 'Di loop atas aset: isi kolom 5, 6, 7 lalu tambahkan kolom 5 ke total.', 'Cells(i, 5).Value = (Cells(i, 2).Value - Cells(i, 3).Value) / Cells(i, 4).Value → Cells(i, 6).Value = Cells(i, 2).Value * (2 / Cells(i, 4).Value) → Cells(i, 7).Value = Cells(i, 2).Value - Cells(i, 6).Value'],
      solution: 'Option Explicit\n\nSub HitungPenyusutan()\n    Dim i As Long, akhir As Long, total As Double\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For i = 2 To akhir\n        Cells(i, 5).Value = (Cells(i, 2).Value - Cells(i, 3).Value) / Cells(i, 4).Value\n        Cells(i, 6).Value = Cells(i, 2).Value * (2 / Cells(i, 4).Value)\n        Cells(i, 7).Value = Cells(i, 2).Value - Cells(i, 6).Value\n        total = total + Cells(i, 5).Value\n    Next i\n    MsgBox "Total penyusutan garis lurus per tahun: " & total\nEnd Sub',
      alts: ['Option Explicit\n\nSub HitungPenyusutan()\n    Dim i As Long, akhir As Long, total As Double\n    Dim harga As Double, residu As Double, umur As Double, gl As Double, ddb As Double\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For i = 2 To akhir\n        harga = Cells(i, 2).Value: residu = Cells(i, 3).Value: umur = Cells(i, 4).Value\n        gl = (harga - residu) / umur\n        ddb = harga * 2 / umur\n        Cells(i, 5).Value = gl\n        Cells(i, 6).Value = ddb\n        Cells(i, 7).Value = harga - ddb\n        total = total + gl\n    Next i\n    MsgBox "Total penyusutan garis lurus per tahun: " & total\nEnd Sub'],
      misconceptions: [{ id: 'lupa-residu', re: /\.value\s*=\s*cells\s*\(\s*i\s*,\s*2\s*\)\.value\s*\/\s*cells\s*\(\s*i\s*,\s*4/i, text: 'Garis lurus memakai (Harga − Residu) ÷ Umur. Kurangi nilai residu lebih dulu.' }],
      wrongs: [{ code: 'Option Explicit\n\nSub HitungPenyusutan()\n    Dim i As Long, akhir As Long, total As Double\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For i = 2 To akhir\n        Cells(i, 5).Value = Cells(i, 2).Value / Cells(i, 4).Value\n        Cells(i, 6).Value = Cells(i, 2).Value * (2 / Cells(i, 4).Value)\n        Cells(i, 7).Value = Cells(i, 2).Value - Cells(i, 6).Value\n        total = total + Cells(i, 5).Value\n    Next i\n    MsgBox "Total penyusutan garis lurus per tahun: " & total\nEnd Sub', tip: 'lupa-residu' }],
      regulasi: { status: 'ilustrasi', catatan: 'Metode akuntansi umum; ketentuan penyusutan fiskal tidak dibahas.' },
      quiz: { q: 'Saldo menurun ganda pada umur manfaat 5 tahun memakai tarif…', options: ['20%', '40%', '50%', '25%'], answer: 1, why: '2 ÷ 5 = 40% dari nilai buku awal tahun berjalan.' },
      data: (rng, vis) => {
        const rows = [['Aset', 'Harga Perolehan', 'Nilai Residu', 'Umur (tahun)', 'Garis Lurus/Tahun', 'Saldo Menurun Th-1', 'Nilai Buku Akhir Th-1']];
        const fixed = [['Laptop', 15000000, 1000000, 4], ['Mesin potong', 80000000, 5000000, 5], ['Kendaraan', 200000000, 20000000, 8]];
        const n = vis ? 3 : between(rng, 3, 6);
        for (let i = 0; i < n; i++) rows.push(vis ? fixed[i].concat([null, null, null]) : [`Aset ${i + 1}`, between(rng, 2, 20) * 10000000, between(rng, 1, 5) * 1000000, pick(rng, [4, 5, 8, 10]), null, null, null]);
        return { sheets: { Aset: rows }, active: 'Aset' };
      },
      expect: (spec) => {
        const cells = {}; let t = 0;
        spec.sheets.Aset.slice(1).forEach((r, i) => { const gl = (r[1] - r[2]) / r[3]; const dd = r[1] * (2 / r[3]); cells[`Aset!E${i + 2}`] = gl; cells[`Aset!F${i + 2}`] = dd; cells[`Aset!G${i + 2}`] = r[1] - dd; t += gl; });
        return { cells, messages: [`Total penyusutan garis lurus per tahun: ${S.numStr(t)}`] };
      },
    },
    {
      id: 'amortisasi', level: 7, title: 'Jadwal angsuran pinjaman (anuitas)', topic: 'WorksheetFunction.Pmt', minutes: 18, caseStudy: true,
      learn: [
        ['p', 'Pinjaman anuitas membayar angsuran tetap tiap bulan. Setiap bulan: bunga = sisa pokok × bunga bulanan; bagian pokok = angsuran − bunga; sisa pokok baru = sisa lama − bagian pokok. Angsuran tetap dihitung dengan Pmt(bunga bulanan, jumlah bulan, pokok), yang bernilai negatif sehingga dipakai −Pmt(...).'],
        ['code', 'Sub CobaPmt()\n    Dim r As Double\n    r = Range("B2").Value / 12\n    Cells(2, 8).Value = -Application.WorksheetFunction.Pmt(r, Range("B3").Value, Range("B1").Value)\nEnd Sub', 'CobaPmt', 'Angsuran bulanan'],
        ['tip', 'Pada akhir tenor, sisa pokok mendekati nol (selisih kecil karena pecahan desimal komputer).'],
      ],
      task: 'Lembar "Pinjaman" berisi Pokok (B1), Bunga per tahun (B2, mis. 0,12) dan Tenor dalam bulan (B3). Judul tabel ada di baris 5 (Bulan, Angsuran, Bunga, Pokok, Sisa). Buat BuatJadwal: untuk bulan 1 sampai tenor, isi mulai baris 6: A = nomor bulan, B = angsuran tetap, C = bunga bulan itu, D = bagian pokok, E = sisa pokok setelah pembayaran.',
      entry: 'BuatJadwal', starter: 'Option Explicit\n\nSub BuatJadwal()\n    Dim pokok As Double, r As Double, n As Long, i As Long\n    Dim angsuran As Double, sisa As Double, bunga As Double\n    \nEnd Sub',
      hints: ['Siapkan: pokok, r = bunga tahunan / 12, n = tenor, lalu angsuran = −Application.WorksheetFunction.Pmt(r, n, pokok).', 'Loop i = 1 To n dengan sisa awal = pokok: bunga = sisa × r; sisa = sisa − (angsuran − bunga).', 'Tulis di baris 5 + i: kolom 1 = i, 2 = angsuran, 3 = bunga, 4 = angsuran − bunga, 5 = sisa.'],
      solution: 'Option Explicit\n\nSub BuatJadwal()\n    Dim pokok As Double, r As Double, n As Long, i As Long\n    Dim angsuran As Double, sisa As Double, bunga As Double\n    pokok = Range("B1").Value\n    r = Range("B2").Value / 12\n    n = Range("B3").Value\n    angsuran = -Application.WorksheetFunction.Pmt(r, n, pokok)\n    sisa = pokok\n    For i = 1 To n\n        bunga = sisa * r\n        sisa = sisa - (angsuran - bunga)\n        Cells(5 + i, 1).Value = i\n        Cells(5 + i, 2).Value = angsuran\n        Cells(5 + i, 3).Value = bunga\n        Cells(5 + i, 4).Value = angsuran - bunga\n        Cells(5 + i, 5).Value = sisa\n    Next i\nEnd Sub',
      alts: ['Option Explicit\n\nSub BuatJadwal()\n    Dim pokok As Double, r As Double, n As Long, i As Long\n    Dim angsuran As Double, sisa As Double, bunga As Double\n    pokok = Range("B1").Value\n    r = Range("B2").Value / 12\n    n = Range("B3").Value\n    angsuran = pokok * r / (1 - (1 + r) ^ -n)\n    sisa = pokok\n    For i = 1 To n\n        bunga = sisa * r\n        Cells(5 + i, 1).Value = i\n        Cells(5 + i, 2).Value = angsuran\n        Cells(5 + i, 3).Value = bunga\n        Cells(5 + i, 4).Value = angsuran - bunga\n        sisa = sisa - Cells(5 + i, 4).Value\n        Cells(5 + i, 5).Value = sisa\n    Next i\nEnd Sub'],
      misconceptions: [{ id: 'bunga-flat', re: /bunga\s*=\s*pokok\s*\*/i, text: 'Bunga anuitas dihitung dari SISA pokok bulan sebelumnya, bukan pokok awal (itu bunga flat).' }],
      wrongs: [{ code: 'Option Explicit\n\nSub BuatJadwal()\n    Dim pokok As Double, r As Double, n As Long, i As Long\n    Dim angsuran As Double, sisa As Double, bunga As Double\n    pokok = Range("B1").Value\n    r = Range("B2").Value / 12\n    n = Range("B3").Value\n    angsuran = -Application.WorksheetFunction.Pmt(r, n, pokok)\n    sisa = pokok\n    For i = 1 To n\n        bunga = pokok * r\n        sisa = sisa - (angsuran - bunga)\n        Cells(5 + i, 1).Value = i\n        Cells(5 + i, 2).Value = angsuran\n        Cells(5 + i, 3).Value = bunga\n        Cells(5 + i, 4).Value = angsuran - bunga\n        Cells(5 + i, 5).Value = sisa\n    Next i\nEnd Sub', tip: 'bunga-flat' }],
      regulasi: { status: 'bukan-regulasi', catatan: 'Perhitungan anuitas standar; bukan simulasi produk kredit tertentu.' },
      quiz: { q: 'Pada angsuran anuitas, seiring waktu bagian bunga dalam angsuran…', options: ['Tetap', 'Membesar', 'Mengecil', 'Menjadi nol di bulan pertama'], answer: 2, why: 'Sisa pokok turun, sehingga bunga (sisa × tarif) mengecil dan bagian pokok membesar.' },
      data: (rng, vis) => {
        const pokok = vis ? 120000000 : between(rng, 5, 50) * 10000000; const rate = vis ? 0.12 : pick(rng, [0.09, 0.12, 0.15]); const n = vis ? 6 : pick(rng, [6, 12]);
        return { sheets: { Pinjaman: [['Pokok', pokok], ['Bunga per tahun', rate], ['Tenor (bulan)', n], [], ['Bulan', 'Angsuran', 'Bunga', 'Pokok', 'Sisa']] }, active: 'Pinjaman' };
      },
      expect: (spec) => {
        const [pokok, rate, n] = [spec.sheets.Pinjaman[0][1], spec.sheets.Pinjaman[1][1], spec.sheets.Pinjaman[2][1]]; const r = rate / 12; const pmt = pokok * r / (1 - Math.pow(1 + r, -n)); let sisa = pokok; const cells = {}; const free = [];
        for (let i = 1; i <= n; i++) { const b = sisa * r; sisa -= pmt - b; const row = 5 + i; cells[`Pinjaman!A${row}`] = i; cells[`Pinjaman!B${row}`] = pmt; cells[`Pinjaman!C${row}`] = b; cells[`Pinjaman!D${row}`] = pmt - b; if (i < n) cells[`Pinjaman!E${row}`] = sisa; else free.push(`Pinjaman!E${row}`); }
        return { cells, free };
      },
    },
    {
      id: 'aging-piutang', level: 7, title: 'Umur piutang (aging schedule)', topic: 'DateDiff & Select Case', minutes: 15, caseStudy: true,
      learn: [
        ['p', 'Aging schedule mengelompokkan piutang menurut lamanya lewat jatuh tempo: belum jatuh tempo, 1–30 hari, 31–60 hari, dan lebih dari 60 hari. Hari keterlambatan = tanggal acuan − tanggal jatuh tempo (DateDiff("d", jatuh_tempo, acuan)).'],
        ['code', 'Sub CobaHari()\n    Cells(2, 9).Value = DateDiff("d", Cells(2, 2).Value, Range("H1").Value)\nEnd Sub', 'CobaHari', 'Selisih hari terhadap tanggal acuan'],
        ['tip', 'Select Case dengan rentang (Case 1 To 30) sangat cocok untuk pengelompokan seperti ini.'],
      ],
      task: 'Lembar "Piutang": Pelanggan (A), Jatuh Tempo (B), Jumlah (C); tanggal acuan di H1. Buat BuatAging: hitung hari keterlambatan lalu salin Jumlah HANYA ke kolom bucket yang sesuai — D bila belum jatuh tempo (≤ 0 hari), E bila 1–30 hari, F bila 31–60 hari, G bila lebih dari 60 hari. Kolom bucket lain dibiarkan kosong (jangan menulis 0).',
      entry: 'BuatAging', starter: 'Option Explicit\n\nSub BuatAging()\n    Dim i As Long, akhir As Long, hari As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    \nEnd Sub',
      hints: ['hari = DateDiff("d", Cells(i, 2).Value, Range("H1").Value).', 'Select Case hari dengan Case Is <= 0, Case 1 To 30, Case 31 To 60, Case Else. Tentukan nomor kolom tujuan.', 'Cells(i, kolom).Value = Cells(i, 3).Value — satu penulisan per baris, ke kolom yang dipilih.'],
      solution: 'Option Explicit\n\nSub BuatAging()\n    Dim i As Long, akhir As Long, hari As Long, kol As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For i = 2 To akhir\n        hari = DateDiff("d", Cells(i, 2).Value, Range("H1").Value)\n        Select Case hari\n            Case Is <= 0: kol = 4\n            Case 1 To 30: kol = 5\n            Case 31 To 60: kol = 6\n            Case Else: kol = 7\n        End Select\n        Cells(i, kol).Value = Cells(i, 3).Value\n    Next i\nEnd Sub',
      alts: ['Option Explicit\n\nSub BuatAging()\n    Dim i As Long, akhir As Long, hari As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For i = 2 To akhir\n        hari = Range("H1").Value - Cells(i, 2).Value\n        If hari <= 0 Then\n            Cells(i, 4).Value = Cells(i, 3).Value\n        ElseIf hari <= 30 Then\n            Cells(i, 5).Value = Cells(i, 3).Value\n        ElseIf hari <= 60 Then\n            Cells(i, 6).Value = Cells(i, 3).Value\n        Else\n            Cells(i, 7).Value = Cells(i, 3).Value\n        End If\n    Next i\nEnd Sub'],
      misconceptions: [{ id: 'tulis-nol', re: /\.value\s*=\s*0\s*$/im, text: 'Isi hanya kolom bucket yang sesuai; kolom lain dibiarkan kosong, bukan diisi 0.' }],
      wrongs: [{ code: 'Option Explicit\n\nSub BuatAging()\n    Dim i As Long, akhir As Long, hari As Long, j As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For i = 2 To akhir\n        For j = 4 To 7\n            Cells(i, j).Value = 0\n        Next j\n        hari = DateDiff("d", Cells(i, 2).Value, Range("H1").Value)\n        If hari <= 0 Then\n            Cells(i, 4).Value = Cells(i, 3).Value\n        ElseIf hari <= 30 Then\n            Cells(i, 5).Value = Cells(i, 3).Value\n        ElseIf hari <= 60 Then\n            Cells(i, 6).Value = Cells(i, 3).Value\n        Else\n            Cells(i, 7).Value = Cells(i, 3).Value\n        End If\n    Next i\nEnd Sub', tip: 'tulis-nol' }],
      regulasi: { status: 'bukan-regulasi', catatan: 'Pengelompokan umur piutang bersifat kebijakan manajemen, bukan ketentuan baku.' },
      quiz: { q: 'Piutang jatuh tempo 1 Juni, tanggal acuan 30 Juni. Masuk kelompok…', options: ['Belum jatuh tempo', '1–30 hari', '31–60 hari', 'Lebih dari 60 hari'], answer: 1, why: 'Selisihnya 29 hari: lewat jatuh tempo 29 hari → kelompok 1–30.' },
      data: (rng, vis) => {
        const rows = [['Pelanggan', 'Jatuh Tempo', 'Jumlah', 'Belum JT', '1-30 hari', '31-60 hari', '>60 hari'].concat([]), []]; rows.length = 1; rows[0][7] = { date: '2026-06-30' };
        const fixed = [['2026-07-15', 100], ['2026-06-30', 200], ['2026-06-01', 300], ['2026-05-01', 400], ['2026-03-10', 500]];
        const n = vis ? 5 : between(rng, 5, 9);
        for (let i = 0; i < n; i++) { const [d, a] = vis ? fixed[i] : [iso(2026, between(rng, 3, 8), between(rng, 1, 28)), between(rng, 1, 50) * 100000]; rows.push([`Pelanggan ${i + 1}`, { date: d }, vis ? a * 10000 : a, null, null, null, null]); }
        return { sheets: { Piutang: rows }, active: 'Piutang' };
      },
      expect: (spec) => {
        const rows = spec.sheets.Piutang; const acuan = ser(rows[0][7].date); const cells = {};
        rows.slice(1).forEach((r, i) => { const h = acuan - ser(r[1].date); const col = h <= 0 ? 'D' : h <= 30 ? 'E' : h <= 60 ? 'F' : 'G'; cells[`Piutang!${col}${i + 2}`] = r[2]; });
        return { cells };
      },
    },
    {
      id: 'rekonsiliasi-bank', level: 7, title: 'Rekonsiliasi bank sederhana', topic: 'Mencocokkan dua lembar', minutes: 18, caseStudy: true,
      learn: [
        ['p', 'Rekonsiliasi mencocokkan catatan buku dengan mutasi bank. Pendekatan sederhana: untuk tiap transaksi buku, cari jumlah yang sama di mutasi bank. Pencocokan bisa dengan perulangan bersarang atau fungsi lembar kerja CountIf.'],
        ['code', 'Sub CobaCountIf()\n    Cells(2, 5).Value = Application.WorksheetFunction.CountIf(Range("B2:B6"), Cells(2, 2).Value)\nEnd Sub', 'CobaCountIf', 'Menghitung kemunculan sebuah jumlah'],
        ['warn', 'Setel ulang penanda "ketemu" (mis. ada = False) di awal pemeriksaan setiap transaksi; kalau tidak, hasil transaksi sebelumnya bocor ke transaksi berikutnya.'],
      ],
      task: 'Lembar "Buku" berisi No Bukti (A) dan Jumlah (B); lembar "Bank" berisi Ref (A) dan Jumlah (B). Buat Rekonsiliasi: untuk tiap baris di "Buku", tulis di kolom C "Cocok" bila jumlah itu ada di kolom B lembar "Bank", selain itu "Tidak ada di bank". Tampilkan: Tidak cocok: <banyak transaksi buku yang tidak ada di bank>',
      entry: 'Rekonsiliasi', starter: 'Option Explicit\n\nSub Rekonsiliasi()\n    Dim wsB As Worksheet, wsK As Worksheet\n    Dim i As Long, j As Long, akhirB As Long, akhirK As Long\n    Dim ada As Boolean, selisih As Long\n    Set wsB = Worksheets("Buku")\n    Set wsK = Worksheets("Bank")\n    akhirB = wsB.Cells(wsB.Rows.Count, 1).End(xlUp).Row\n    akhirK = wsK.Cells(wsK.Rows.Count, 1).End(xlUp).Row\n    \nEnd Sub',
      hints: ['Loop luar atas baris Buku (i), loop dalam atas baris Bank (j).', 'Awal tiap i: ada = False. Bila wsK.Cells(j, 2).Value = wsB.Cells(i, 2).Value maka ada = True.', 'Setelah loop dalam: tulis "Cocok" atau "Tidak ada di bank" ke wsB.Cells(i, 3); tambahkan selisih bila tidak ada. Akhirnya MsgBox "Tidak cocok: " & selisih.'],
      solution: 'Option Explicit\n\nSub Rekonsiliasi()\n    Dim wsB As Worksheet, wsK As Worksheet\n    Dim i As Long, j As Long, akhirB As Long, akhirK As Long\n    Dim ada As Boolean, selisih As Long\n    Set wsB = Worksheets("Buku")\n    Set wsK = Worksheets("Bank")\n    akhirB = wsB.Cells(wsB.Rows.Count, 1).End(xlUp).Row\n    akhirK = wsK.Cells(wsK.Rows.Count, 1).End(xlUp).Row\n    For i = 2 To akhirB\n        ada = False\n        For j = 2 To akhirK\n            If wsK.Cells(j, 2).Value = wsB.Cells(i, 2).Value Then ada = True\n        Next j\n        If ada Then\n            wsB.Cells(i, 3).Value = "Cocok"\n        Else\n            wsB.Cells(i, 3).Value = "Tidak ada di bank"\n            selisih = selisih + 1\n        End If\n    Next i\n    MsgBox "Tidak cocok: " & selisih\nEnd Sub',
      alts: ['Option Explicit\n\nSub Rekonsiliasi()\n    Dim wsB As Worksheet, wsK As Worksheet\n    Dim i As Long, akhirB As Long, akhirK As Long, selisih As Long\n    Set wsB = Worksheets("Buku")\n    Set wsK = Worksheets("Bank")\n    akhirB = wsB.Cells(wsB.Rows.Count, 1).End(xlUp).Row\n    akhirK = wsK.Cells(wsK.Rows.Count, 1).End(xlUp).Row\n    For i = 2 To akhirB\n        If Application.WorksheetFunction.CountIf(wsK.Range("B2:B" & akhirK), wsB.Cells(i, 2).Value) > 0 Then\n            wsB.Cells(i, 3).Value = "Cocok"\n        Else\n            wsB.Cells(i, 3).Value = "Tidak ada di bank"\n            selisih = selisih + 1\n        End If\n    Next i\n    MsgBox "Tidak cocok: " & selisih\nEnd Sub'],
      uses: [{ label: 'Memakai lembar kerja (Worksheets)', re: /\bworksheets\s*\(/i }],
      misconceptions: [{ id: 'lupa-reset-ada', re: /ada\s*=\s*false/i, missing: true, text: 'Setel ulang ada = False di awal pemeriksaan tiap transaksi; kalau tidak, status "ketemu" bocor ke baris berikutnya.' }],
      wrongs: [{ code: 'Option Explicit\n\nSub Rekonsiliasi()\n    Dim wsB As Worksheet, wsK As Worksheet\n    Dim i As Long, j As Long, akhirB As Long, akhirK As Long\n    Dim ada As Boolean, selisih As Long\n    Set wsB = Worksheets("Buku")\n    Set wsK = Worksheets("Bank")\n    akhirB = wsB.Cells(wsB.Rows.Count, 1).End(xlUp).Row\n    akhirK = wsK.Cells(wsK.Rows.Count, 1).End(xlUp).Row\n    For i = 2 To akhirB\n        For j = 2 To akhirK\n            If wsK.Cells(j, 2).Value = wsB.Cells(i, 2).Value Then ada = True\n        Next j\n        If ada Then\n            wsB.Cells(i, 3).Value = "Cocok"\n        Else\n            wsB.Cells(i, 3).Value = "Tidak ada di bank"\n            selisih = selisih + 1\n        End If\n    Next i\n    MsgBox "Tidak cocok: " & selisih\nEnd Sub', tip: 'lupa-reset-ada' }],
      regulasi: { status: 'bukan-regulasi', catatan: 'Pencocokan berdasarkan jumlah saja; rekonsiliasi nyata juga memeriksa tanggal, referensi, dan selisih waktu.' },
      quiz: { q: 'Mengapa penanda "ada" harus disetel ulang untuk setiap transaksi buku?', options: ['Agar loop lebih cepat', 'Agar hasil transaksi sebelumnya tidak terbawa', 'Karena Boolean otomatis kosong', 'Agar Excel menyimpan hasilnya'], answer: 1, why: 'Variabel tetap menyimpan nilai terakhir; tanpa reset, "True" dari baris lama membuat baris baru tampak cocok.' },
      data: (rng, vis) => {
        const n = vis ? 5 : between(rng, 5, 8); const amounts = []; while (amounts.length < n) { const a = between(rng, 4, 400) * 25000; if (!amounts.includes(a)) amounts.push(a); }
        const buku = [['No Bukti', 'Jumlah', 'Status']]; amounts.forEach((a, i) => buku.push([`BK-${i + 1}`, vis ? [500000, 250000, 1200000, 75000, 900000][i] : a, null]));
        const base = buku.slice(1).map((r) => r[1]); const bank = [['Ref', 'Jumlah']];
        base.forEach((a, i) => { if (vis ? i !== 1 && i !== 3 : rng() < 0.7) bank.push([`TRX-${i + 1}`, a]); });
        bank.push(['TRX-X1', vis ? 333000 : 777000 + between(rng, 1, 9)], ['TRX-X2', vis ? 444000 : 888000 + between(rng, 1, 9)]);
        return { sheets: { Buku: buku, Bank: bank }, active: 'Buku' };
      },
      expect: (spec) => {
        const bank = new Set(spec.sheets.Bank.slice(1).map((r) => r[1])); const cells = {}; let miss = 0;
        spec.sheets.Buku.slice(1).forEach((r, i) => { const ok = bank.has(r[1]); cells[`Buku!C${i + 2}`] = ok ? 'Cocok' : 'Tidak ada di bank'; if (!ok) miss++; });
        return { cells, messages: [`Tidak cocok: ${miss}`] };
      },
    },
    {
      id: 'rekap-ppn', level: 7, title: 'Rekap PPN Keluaran dan Masukan per masa', topic: 'Month() & akumulasi', minutes: 20, caseStudy: true,
      learn: [
        ['p', 'Per masa pajak (bulan), PPN Keluaran (atas penjualan) dikurangi PPN Masukan (atas pembelian) menghasilkan selisih yang kurang atau lebih bayar. Dari kolom tanggal, Month(tanggal) memberi nomor bulan untuk mengelompokkan faktur.'],
        ['code', 'Sub CobaBulan()\n    Cells(2, 9).Value = Month(Cells(2, 1).Value)\n    Cells(3, 9).Value = Cells(2, 3).Value * Range("H1").Value\nEnd Sub', 'CobaBulan', 'Nomor bulan dan PPN dari DPP × tarif'],
        ['warn', 'Tarif pada sel H1 lembar "Faktur" adalah parameter CONTOH untuk latihan (bukan rujukan tarif yang berlaku). Selalu rujuk ketentuan terbaru untuk perhitungan sebenarnya.'],
      ],
      task: 'Lembar "Faktur": Tanggal (A), Jenis ("Keluaran"/"Masukan") (B), DPP (C), PPN (D); tarif contoh di H1. Lembar "Rekap" berisi nomor masa (bulan) 1–3 di A2:A4. Buat RekapPpn: (1) isi Faktur!D = DPP × tarif H1; (2) di "Rekap", isi B = total PPN Keluaran, C = total PPN Masukan, dan D = B − C untuk bulan pada kolom A.',
      entry: 'RekapPpn', starter: 'Option Explicit\n\nSub RekapPpn()\n    Dim wsF As Worksheet, wsR As Worksheet\n    Dim i As Long, j As Long, akhir As Long\n    Dim keluar As Double, masuk As Double\n    Set wsF = Worksheets("Faktur")\n    Set wsR = Worksheets("Rekap")\n    akhir = wsF.Cells(wsF.Rows.Count, 1).End(xlUp).Row\n    \nEnd Sub',
      hints: ['Langkah 1: loop faktur, wsF.Cells(j, 4).Value = wsF.Cells(j, 3).Value * wsF.Range("H1").Value.', 'Langkah 2: untuk tiap bulan di Rekap (i = 2 To 4), nol-kan keluar & masuk, loop faktur: bila Month(wsF.Cells(j, 1).Value) = wsR.Cells(i, 1).Value, tambah ke keluar atau masuk menurut Jenis.', 'Tulis wsR.Cells(i, 2) = keluar, wsR.Cells(i, 3) = masuk, wsR.Cells(i, 4) = keluar − masuk.'],
      solution: 'Option Explicit\n\nSub RekapPpn()\n    Dim wsF As Worksheet, wsR As Worksheet\n    Dim i As Long, j As Long, akhir As Long\n    Dim keluar As Double, masuk As Double\n    Set wsF = Worksheets("Faktur")\n    Set wsR = Worksheets("Rekap")\n    akhir = wsF.Cells(wsF.Rows.Count, 1).End(xlUp).Row\n    For j = 2 To akhir\n        wsF.Cells(j, 4).Value = wsF.Cells(j, 3).Value * wsF.Range("H1").Value\n    Next j\n    For i = 2 To 4\n        keluar = 0\n        masuk = 0\n        For j = 2 To akhir\n            If Month(wsF.Cells(j, 1).Value) = wsR.Cells(i, 1).Value Then\n                Select Case wsF.Cells(j, 2).Value\n                    Case "Keluaran": keluar = keluar + wsF.Cells(j, 4).Value\n                    Case "Masukan": masuk = masuk + wsF.Cells(j, 4).Value\n                End Select\n            End If\n        Next j\n        wsR.Cells(i, 2).Value = keluar\n        wsR.Cells(i, 3).Value = masuk\n        wsR.Cells(i, 4).Value = keluar - masuk\n    Next i\nEnd Sub',
      alts: ['Option Explicit\n\nSub RekapPpn()\n    Dim wsF As Worksheet, wsR As Worksheet\n    Dim i As Long, j As Long, akhir As Long\n    Dim keluar As Double, masuk As Double, tarif As Double\n    Set wsF = Worksheets("Faktur")\n    Set wsR = Worksheets("Rekap")\n    tarif = wsF.Range("H1").Value\n    akhir = wsF.Cells(wsF.Rows.Count, 1).End(xlUp).Row\n    For j = 2 To akhir\n        wsF.Cells(j, 4).Value = wsF.Cells(j, 3).Value * tarif\n    Next j\n    For i = 2 To 4\n        keluar = 0: masuk = 0\n        For j = 2 To akhir\n            If Month(wsF.Cells(j, 1).Value) = wsR.Cells(i, 1).Value Then\n                If wsF.Cells(j, 2).Value = "Keluaran" Then\n                    keluar = keluar + wsF.Cells(j, 4).Value\n                ElseIf wsF.Cells(j, 2).Value = "Masukan" Then\n                    masuk = masuk + wsF.Cells(j, 4).Value\n                End If\n            End If\n        Next j\n        wsR.Cells(i, 2).Value = keluar\n        wsR.Cells(i, 3).Value = masuk\n        wsR.Cells(i, 4).Value = keluar - masuk\n    Next i\nEnd Sub'],
      uses: [{ label: 'Memakai lembar kerja (Worksheets)', re: /\bworksheets\s*\(/i }],
      misconceptions: [{ id: 'selisih-terbalik', re: /cells\s*\(\s*i\s*,\s*4\s*\)\s*\.value\s*=\s*masuk\s*-\s*keluar\b/i, text: 'Selisih = PPN Keluaran − PPN Masukan (keluar dikurangi masuk), bukan sebaliknya.' }, { id: 'lupa-nol', re: /keluar\s*=\s*0/i, missing: true, text: 'Nol-kan penampung keluar/masuk di awal tiap bulan; kalau tidak, bulan sebelumnya ikut menumpuk.' }],
      wrongs: [{ code: 'Option Explicit\n\nSub RekapPpn()\n    Dim wsF As Worksheet, wsR As Worksheet\n    Dim i As Long, j As Long, akhir As Long\n    Dim keluar As Double, masuk As Double\n    Set wsF = Worksheets("Faktur")\n    Set wsR = Worksheets("Rekap")\n    akhir = wsF.Cells(wsF.Rows.Count, 1).End(xlUp).Row\n    For j = 2 To akhir\n        wsF.Cells(j, 4).Value = wsF.Cells(j, 3).Value * wsF.Range("H1").Value\n    Next j\n    For i = 2 To 4\n        For j = 2 To akhir\n            If Month(wsF.Cells(j, 1).Value) = wsR.Cells(i, 1).Value Then\n                If wsF.Cells(j, 2).Value = "Keluaran" Then keluar = keluar + wsF.Cells(j, 4).Value Else masuk = masuk + wsF.Cells(j, 4).Value\n            End If\n        Next j\n        wsR.Cells(i, 2).Value = keluar\n        wsR.Cells(i, 3).Value = masuk\n        wsR.Cells(i, 4).Value = keluar - masuk\n    Next i\nEnd Sub', tip: 'lupa-nol' }],
      regulasi: { status: 'ilustrasi', catatan: 'Tarif pada H1 adalah parameter latihan; alur Keluaran − Masukan hanya gambaran umum, bukan panduan pelaporan SPT Masa.' },
      quiz: { q: 'Selisih PPN Keluaran − PPN Masukan bernilai positif berarti…', options: ['Lebih bayar', 'Kurang bayar (perlu disetor)', 'Tidak ada kewajiban', 'Faktur salah'], answer: 1, why: 'Keluaran lebih besar dari Masukan → ada kekurangan yang harus disetor (pada alur umum).' },
      data: (rng, vis) => {
        const rows = [['Tanggal', 'Jenis', 'DPP', 'PPN', null, null, 'Tarif contoh', 0.11]];
        const fixed = [['2026-01-10', 'Keluaran', 10000000], ['2026-01-20', 'Masukan', 4000000], ['2026-02-05', 'Keluaran', 7000000], ['2026-02-15', 'Masukan', 9000000], ['2026-03-01', 'Keluaran', 3000000], ['2026-03-02', 'Keluaran', 2000000]];
        const n = vis ? 6 : between(rng, 8, 14);
        for (let i = 0; i < n; i++) { const [d, j, dpp] = vis ? fixed[i] : [iso(2026, between(rng, 1, 3), between(rng, 1, 28)), pick(rng, ['Keluaran', 'Masukan']), between(rng, 1, 30) * 1000000]; rows.push([{ date: d }, j, dpp, null]); }
        return { sheets: { Faktur: rows, Rekap: [['Masa (bulan)', 'PPN Keluaran', 'PPN Masukan', 'Selisih'], [1], [2], [3]] }, active: 'Faktur' };
      },
      expect: (spec) => {
        const rows = spec.sheets.Faktur; const tarif = rows[0][7]; const cells = {}; const agg = { 1: [0, 0], 2: [0, 0], 3: [0, 0] };
        rows.slice(1).forEach((r, i) => { const p = r[2] * tarif; cells[`Faktur!D${i + 2}`] = p; const m = ser(r[0].date) && S.serialToYMD(ser(r[0].date)).m; agg[m][r[1] === 'Keluaran' ? 0 : 1] += p; });
        [1, 2, 3].forEach((m, i) => { cells[`Rekap!B${i + 2}`] = agg[m][0]; cells[`Rekap!C${i + 2}`] = agg[m][1]; cells[`Rekap!D${i + 2}`] = agg[m][0] - agg[m][1]; });
        return { cells };
      },
    },
    {
      id: 'pph21-desember', level: 7, title: 'PPh 21 masa pajak terakhir', topic: 'Function bertingkat + pembulatan', minutes: 20, caseStudy: true,
      learn: [
        ['p', 'Pada masa pajak terakhir, PPh 21 dihitung ulang: PPh terutang setahun dikurangi PPh 21 yang sudah dipotong pada masa sebelumnya (Januari–November). Hasil negatif berarti kelebihan potong. Fungsi tarif progresif sudah disediakan di kode awal (HitungPPh) — Anda melengkapi fungsi masa terakhir.'],
        ['list', ['Penghasilan Kena Pajak (PKP) = penghasilan neto setahun − PTKP; bila negatif, PKP = 0.', 'PKP dibulatkan ke bawah hingga ribuan penuh.', 'PPh setahun = HitungPPh(PKP).', 'PPh masa terakhir = PPh setahun − PPh 21 Januari–November.']],
        ['warn', 'Alur dan pembulatan di atas mengikuti rumusan soal latihan ini dan BELUM ditinjau ahli pajak. Nilai PTKP pada contoh adalah masukan latihan, bukan rujukan. Rujuk ketentuan terbaru untuk perhitungan sesungguhnya.'],
        ['tip', 'Int(x / 1000) * 1000 membulatkan x ke bawah ke ribuan penuh (untuk x positif).'],
      ],
      task: 'Lengkapi Function PPh21Desember(neto, ptkp, pphJanNov) As Double sesuai empat langkah di atas. Fungsi HitungPPh sudah tersedia di kode awal (jangan diubah).',
      entry: 'PPh21Desember',
      starter: `Option Explicit\n\n${PPH_FN}\n\nFunction PPh21Desember(neto As Double, ptkp As Double, pphJanNov As Double) As Double\n    \nEnd Function`,
      hints: ['Hitung pkp = neto − ptkp; bila di bawah 0, jadikan 0.', 'Bulatkan: pkp = Int(pkp / 1000) * 1000.', 'PPh21Desember = HitungPPh(pkp) − pphJanNov.'],
      solution: `Option Explicit\n\n${PPH_FN}\n\nFunction PPh21Desember(neto As Double, ptkp As Double, pphJanNov As Double) As Double\n    Dim pkp As Double\n    pkp = neto - ptkp\n    If pkp < 0 Then pkp = 0\n    pkp = Int(pkp / 1000) * 1000\n    PPh21Desember = HitungPPh(pkp) - pphJanNov\nEnd Function`,
      alts: [`Option Explicit\n\n${PPH_FN}\n\nFunction PPh21Desember(neto As Double, ptkp As Double, pphJanNov As Double) As Double\n    Dim pkp As Double\n    pkp = Application.WorksheetFunction.Max(0, neto - ptkp)\n    pkp = Application.WorksheetFunction.RoundDown(pkp / 1000, 0) * 1000\n    PPh21Desember = HitungPPh(pkp) - pphJanNov\nEnd Function`],
      misconceptions: [{ id: 'tanpa-bulat', re: /\bint\s*\(|rounddown|\bfix\s*\(/i, missing: true, text: 'PKP dibulatkan ke bawah ke ribuan penuh: pkp = Int(pkp / 1000) * 1000.' }],
      wrongs: [{ code: `Option Explicit\n\n${PPH_FN}\n\nFunction PPh21Desember(neto As Double, ptkp As Double, pphJanNov As Double) As Double\n    Dim pkp As Double\n    pkp = neto - ptkp\n    If pkp < 0 Then pkp = 0\n    PPh21Desember = HitungPPh(pkp) - pphJanNov\nEnd Function`, tip: 'tanpa-bulat' }],
      regulasi: { status: 'belum-ditinjau', sumber: 'Alur PPh 21 masa pajak terakhir (PPh setahun dikurangi PPh 21 masa Januari–November) dan pembulatan PKP ke ribuan penuh sebagaimana dirumuskan dalam soal; tarif progresif mengikuti Pasal 17 UU PPh (UU HPP).', terakhirDicek: null, catatan: 'Belum ditinjau ahli pajak. Nilai PTKP hanyalah masukan latihan.' },
      quiz: { q: 'Hasil PPh21Desember bernilai negatif berarti…', options: ['Kurang potong', 'Lebih potong (kelebihan pemotongan Januari–November)', 'Tidak ada pajak', 'Terjadi error'], answer: 1, why: 'PPh setahun lebih kecil daripada yang sudah dipotong; selisihnya adalah kelebihan potong.' },
      data: () => ({ sheets: { Data: [['x']] } }),
      fn: { cases: [[[120000000, 54000000, 3000000], pphDesember(120000000, 54000000, 3000000)], [[60000000, 54000000, 0], pphDesember(60000000, 54000000, 0)], [[50000000, 54000000, 0], 0], [[200000999, 54000000, 10000000], pphDesember(200000999, 54000000, 10000000)], [[400000000, 58500000, 40000000], pphDesember(400000000, 58500000, 40000000)], [[100000000, 54000000, 6000000], pphDesember(100000000, 54000000, 6000000)]] },
      expect: () => ({ cells: {} }),
    },
    {
      id: 'stok-fifo', level: 7, title: 'Persediaan metode FIFO', topic: 'Larik sebagai antrean', minutes: 25, caseStudy: true,
      learn: [
        ['p', 'FIFO (first-in, first-out): barang yang keluar dihargai dari lot pembelian TERTUA yang masih tersisa. Simpan setiap pembelian sebagai satu lot (qty, harga) dalam larik, dan jaga penunjuk "lot tertua" (awal). Saat barang keluar, ambil dari lot awal; bila habis, geser awal ke lot berikutnya.'],
        ['code', 'Sub CobaLot()\n    Dim qty(1 To 5) As Double\n    qty(1) = 10: qty(2) = 5\n    qty(1) = qty(1) - 4\n    Cells(2, 8).Value = qty(1) & " / " & qty(2)\nEnd Sub', 'CobaLot', 'Mengurangi satu lot'],
        ['warn', 'Satu transaksi keluar bisa menghabiskan beberapa lot sekaligus — gunakan perulangan Do While sampai kebutuhan terpenuhi.'],
        ['tip', 'Pada soal ini stok selalu cukup, dan jumlah transaksi tidak lebih dari 50 baris.'],
      ],
      task: 'Lembar "Mutasi": Tipe ("Masuk"/"Keluar") di A, Qty di B, Harga satuan di C (hanya untuk Masuk). Buat HitungFifo: tulis di lembar "Hasil" B1 = total HPP seluruh barang keluar (FIFO), B2 = sisa qty, B3 = nilai persediaan akhir (sisa qty × harga lot masing-masing).',
      entry: 'HitungFifo', starter: 'Option Explicit\n\nSub HitungFifo()\n    Dim qty(1 To 50) As Double, harga(1 To 50) As Double\n    Dim n As Long, awal As Long, i As Long, k As Long, akhir As Long\n    Dim butuh As Double, ambil As Double, hpp As Double, sisaQty As Double, nilai As Double\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    awal = 1\n    \nEnd Sub',
      hints: ['Baris "Masuk": n = n + 1, simpan qty(n) dan harga(n). Baris "Keluar": butuh = qty keluar.', 'Selama butuh > 0: ambil = qty(awal) (dibatasi butuh), hpp bertambah ambil × harga(awal), kurangi qty(awal) dan butuh; bila qty(awal) = 0 geser awal.', 'Setelah semua baris: jumlahkan qty(k) dan qty(k) × harga(k) untuk k = awal sampai n, lalu tulis ke Worksheets("Hasil").Range("B1:B3").'],
      solution: FIFO_SOL,
      alts: [FIFO_SOL.replace('                ambil = qty(awal)\n                If ambil > butuh Then ambil = butuh\n', '                If qty(awal) <= butuh Then\n                    ambil = qty(awal)\n                Else\n                    ambil = butuh\n                End If\n')],
      uses: [{ label: 'Memakai larik untuk menyimpan lot', re: /\bdim\s+\w+\s*\(/i }],
      misconceptions: [{ id: 'bukan-fifo', re: /harga\s*\(\s*1\s*\)/i, text: 'FIFO mengambil dari lot TERTUA yang masih tersisa (harga(awal)), bukan selalu lot pertama.' }],
      wrongs: [{ code: FIFO_SOL.replace('ambil * harga(awal)', 'ambil * harga(1)'), tip: 'bukan-fifo' }],
      regulasi: { status: 'bukan-regulasi', catatan: 'Contoh perhitungan FIFO; pilihan metode persediaan menurut standar akuntansi/pajak tidak dibahas.' },
      quiz: { q: 'Pada FIFO, barang yang dijual dihargai berdasarkan…', options: ['Lot pembelian terbaru', 'Lot pembelian tertua yang masih ada', 'Rata-rata seluruh pembelian', 'Harga jual'], answer: 1, why: 'First-in, first-out: yang pertama masuk dianggap pertama keluar.' },
      data: (rng, vis) => ({ sheets: { Mutasi: genMutasi(rng, vis), Hasil: [['HPP keluaran', null], ['Sisa qty', null], ['Nilai persediaan akhir', null]] }, active: 'Mutasi' }),
      expect: (spec) => { const f = fifo(spec.sheets.Mutasi); return { cells: { 'Hasil!B1': f.hpp, 'Hasil!B2': f.qty, 'Hasil!B3': f.nilai } }; },
    },
    {
      id: 'konsolidasi-lk', level: 7, title: 'Konsolidasi dan eliminasi antar-entitas', topic: 'Banyak lembar + eliminasi', minutes: 20, caseStudy: true,
      learn: [
        ['p', 'Saat menggabungkan laporan dua entitas dalam satu grup, saldo antar-entitas (mis. Piutang Afiliasi di satu pihak dan Utang Afiliasi di pihak lain) harus dieliminasi agar tidak dihitung ganda. Konsolidasi = Saldo A + Saldo B − Eliminasi, per akun.'],
        ['code', 'Sub CobaEliminasi()\n    Cells(2, 8).Value = Worksheets("Entitas A").Cells(2, 2).Value + Worksheets("Entitas B").Cells(2, 2).Value\nEnd Sub', 'CobaEliminasi', 'Menjumlahkan saldo akun yang sama dari dua lembar'],
        ['warn', 'Ini contoh sederhana untuk melatih VBA antarlembar, bukan prosedur penyusunan laporan keuangan konsolidasian yang lengkap.'],
      ],
      task: 'Lembar "Entitas A" dan "Entitas B" memuat Akun (A) dan Saldo (B) pada baris 2–6 dengan urutan akun yang sama. Lembar "Eliminasi" (A2:B3) memuat akun dan nilai yang harus dieliminasi. Buat Konsolidasikan: isi "Konsolidasi"!B2:B6 = Saldo A + Saldo B − eliminasi untuk akun yang sama (0 bila akun tidak ada di lembar Eliminasi).',
      entry: 'Konsolidasikan', starter: 'Option Explicit\n\nSub Konsolidasikan()\n    Dim i As Long, j As Long, elim As Double, nama As String\n    \nEnd Sub',
      hints: ['Untuk tiap akun (i = 2 To 6): ambil namanya dari Worksheets("Konsolidasi").Cells(i, 1).', 'Cari di Eliminasi (baris 2–3): bila namanya sama, elim = nilainya; awali dengan elim = 0.', 'Hasil: Entitas A + Entitas B − elim, ditulis ke Worksheets("Konsolidasi").Cells(i, 2).'],
      solution: 'Option Explicit\n\nSub Konsolidasikan()\n    Dim i As Long, j As Long, elim As Double, nama As String\n    For i = 2 To 6\n        nama = Worksheets("Konsolidasi").Cells(i, 1).Value\n        elim = 0\n        For j = 2 To 3\n            If Worksheets("Eliminasi").Cells(j, 1).Value = nama Then elim = Worksheets("Eliminasi").Cells(j, 2).Value\n        Next j\n        Worksheets("Konsolidasi").Cells(i, 2).Value = Worksheets("Entitas A").Cells(i, 2).Value + Worksheets("Entitas B").Cells(i, 2).Value - elim\n    Next i\nEnd Sub',
      alts: ['Option Explicit\n\nSub Konsolidasikan()\n    Dim i As Long, elim As Double, nama As String\n    For i = 2 To 6\n        nama = Worksheets("Konsolidasi").Cells(i, 1).Value\n        elim = Application.WorksheetFunction.SumIf(Worksheets("Eliminasi").Range("A2:A3"), nama, Worksheets("Eliminasi").Range("B2:B3"))\n        Worksheets("Konsolidasi").Cells(i, 2).Value = Worksheets("Entitas A").Cells(i, 2).Value + Worksheets("Entitas B").Cells(i, 2).Value - elim\n    Next i\nEnd Sub'],
      uses: [{ label: 'Memakai lembar kerja (Worksheets)', re: /\bworksheets\s*\(/i }],
      misconceptions: [{ id: 'lupa-eliminasi', re: /eliminasi/i, missing: true, text: 'Saldo antar-entitas harus dieliminasi: kurangi nilai dari lembar Eliminasi untuk akun yang sama.' }],
      wrongs: [{ code: 'Option Explicit\n\nSub Konsolidasikan()\n    Dim i As Long\n    For i = 2 To 6\n        Worksheets("Konsolidasi").Cells(i, 2).Value = Worksheets("Entitas A").Cells(i, 2).Value + Worksheets("Entitas B").Cells(i, 2).Value\n    Next i\nEnd Sub', tip: 'lupa-eliminasi' }],
      regulasi: { status: 'bukan-regulasi', catatan: 'Ilustrasi eliminasi saldo antar-entitas; bukan penyusunan laporan konsolidasian lengkap.' },
      quiz: { q: 'Mengapa Piutang Afiliasi dan Utang Afiliasi dieliminasi saat konsolidasi?', options: ['Karena nilainya selalu nol', 'Agar saldo antar-entitas dalam satu grup tidak dihitung ganda', 'Agar total aset bertambah', 'Karena Excel menolak angka kembar'], answer: 1, why: 'Dari sudut pandang grup, tagihan dan utang antar anggota grup saling menghapus.' },
      data: (rng, vis) => {
        const akun = ['Kas', 'Piutang Afiliasi', 'Persediaan', 'Utang Afiliasi', 'Modal']; const X = vis ? 5000000 : between(rng, 1, 20) * 1000000;
        const mk = (isA) => [['Akun', 'Saldo']].concat(akun.map((a, i) => [a, a === 'Piutang Afiliasi' ? (isA ? X : 0) : a === 'Utang Afiliasi' ? (isA ? 0 : X) : (vis ? (isA ? [10, 0, 30, 0, 50][i] : [20, 0, 15, 0, 25][i]) * 1000000 : between(rng, 1, 90) * 1000000)]));
        return { sheets: { 'Entitas A': mk(true), 'Entitas B': mk(false), Eliminasi: [['Akun', 'Nilai'], ['Piutang Afiliasi', X], ['Utang Afiliasi', X]], Konsolidasi: [['Akun', 'Saldo']].concat(akun.map((a) => [a, null])) }, active: 'Konsolidasi' };
      },
      expect: (spec) => {
        const cells = {}; const elim = Object.fromEntries(spec.sheets.Eliminasi.slice(1));
        spec.sheets.Konsolidasi.slice(1).forEach((r, i) => { cells[`Konsolidasi!B${i + 2}`] = spec.sheets['Entitas A'][i + 1][1] + spec.sheets['Entitas B'][i + 1][1] - (elim[r[0]] || 0); });
        return { cells };
      },
    },
  ]);
  const ppn = g.VBALessons.LESSONS.find((l) => l.id === 'rekap-ppn');
  ppn.wrongs.push({ code: ppn.solution.replace('keluar - masuk', 'masuk - keluar'), tip: 'selisih-terbalik' });
})(typeof globalThis !== 'undefined' ? globalThis : this);
