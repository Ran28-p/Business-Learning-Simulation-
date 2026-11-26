/* lessons/latihan-ragam.js — jenis latihan selain "tulis kode": temukan bug (debug), prediksi keluaran (predict),
 * susun baris (parsons), dan refaktor. Memakai data & hasil harapan pelajaran dasar yang sudah ada. Didaftarkan SETELAH semua level. */
(function (g) {
  'use strict';
  const L = g.VBALessons;
  const base = (id) => L.LESSONS.find((l) => l.id === id);
  const sheetData = L.helpers.sheetData; const CANON5 = L.helpers.CANON5;
  const reuse = (id) => { const b = base(id); return { data: b.data, expect: b.expect }; };

  L.register([
    // ---------------- Temukan bug ----------------
    {
      id: 'debug-akumulasi', level: 2, kind: 'debug', title: 'Temukan bug: total tidak pernah benar', topic: 'Debugging: akumulator', minutes: 8,
      learn: [
        ['p', 'Makro di bawah sudah bisa dijalankan tanpa error, tetapi hasilnya salah. Itu jenis bug yang paling sering: logika keliru, bukan salah ketik. Strategi: jalankan, bandingkan hasil dengan yang diharapkan, lalu telusuri dengan tombol "Langkah demi langkah" dan perhatikan nilai variabel pada tiap putaran.'],
        ['tip', 'Pada mode langkah, lihat tabel variabel: bila nilai jumlah tidak pernah bertambah lebih dari satu baris, ada yang menimpanya.'],
      ],
      task: 'Makro ini seharusnya menjumlahkan seluruh kolom E, menulis hasilnya tepat di bawah data, dan menampilkan "Total penjualan: <angka>". Namun hasilnya selalu salah. Temukan dan perbaiki bug-nya (hanya perlu mengubah sedikit).',
      entry: 'RekapPenjualan',
      starter: 'Option Explicit\n\nSub RekapPenjualan()\n    Dim baris As Long, akhir As Long, jumlah As Double\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For baris = 2 To akhir\n        jumlah = 0\n        jumlah = jumlah + Cells(baris, 5).Value\n    Next baris\n    Cells(akhir + 1, 5).Value = jumlah\n    MsgBox "Total penjualan: " & jumlah\nEnd Sub',
      hints: ['Perhatikan apa yang terjadi pada jumlah di setiap putaran loop.', 'Baris jumlah = 0 berada DI DALAM loop: penampung dikosongkan di tiap putaran.', 'Hapus baris jumlah = 0 dari dalam loop (variabel numerik sudah mulai dari 0).'],
      solution: 'Option Explicit\n\nSub RekapPenjualan()\n    Dim baris As Long, akhir As Long, jumlah As Double\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For baris = 2 To akhir\n        jumlah = jumlah + Cells(baris, 5).Value\n    Next baris\n    Cells(akhir + 1, 5).Value = jumlah\n    MsgBox "Total penjualan: " & jumlah\nEnd Sub',
      alts: ['Option Explicit\n\nSub RekapPenjualan()\n    Dim baris As Long, akhir As Long, jumlah As Double\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    jumlah = 0\n    For baris = 2 To akhir\n        jumlah = jumlah + Cells(baris, 5).Value\n    Next baris\n    Cells(akhir + 1, 5).Value = jumlah\n    MsgBox "Total penjualan: " & jumlah\nEnd Sub'],
      misconceptions: [{ id: 'reset-dalam-loop', re: /for\b[\s\S]*?jumlah\s*=\s*0[\s\S]*?next/i, text: 'jumlah = 0 di dalam loop mengosongkan penampung pada setiap putaran. Setel nol sekali SEBELUM loop (atau hapus).' }],
      wrongs: [{ code: 'Option Explicit\n\nSub RekapPenjualan()\n    Dim baris As Long, akhir As Long, jumlah As Double\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For baris = 2 To akhir\n        jumlah = 0\n        jumlah = jumlah + Cells(baris, 5).Value\n    Next baris\n    Cells(akhir + 1, 5).Value = jumlah\n    MsgBox "Total penjualan: " & jumlah\nEnd Sub', tip: 'reset-dalam-loop' }],
      quiz: { q: 'Variabel Double yang baru dideklarasikan bernilai awal…', options: ['Empty', '0', 'Error', '1'], answer: 1, why: 'Variabel numerik mulai dari 0, jadi tidak perlu jumlah = 0 di dalam loop.' },
      ...reuse('akumulasi'),
    },
    {
      id: 'debug-batas', level: 3, kind: 'debug', title: 'Temukan bug: baris terakhir terlewat', topic: 'Debugging: off-by-one', minutes: 8,
      learn: [
        ['p', 'Bug "off-by-one" (selisih satu) sangat umum pada perulangan: batas atas kurang atau lebih satu. Cirinya: hampir semua baris benar, tetapi baris pertama atau terakhir salah atau kosong.'],
        ['tip', 'Jalankan makro lalu periksa BARIS TERAKHIR data di Buku Kerja — apakah kolom F terisi?'],
      ],
      task: 'Makro ini seharusnya menandai SEMUA baris data di kolom F ("Target tercapai" bila total ≥ 500000, selain itu "Perlu ditingkatkan"), tetapi satu baris tidak pernah terisi. Temukan dan perbaiki bug-nya.',
      entry: 'TandaiTargetPenjualan',
      starter: 'Option Explicit\n\nSub TandaiTargetPenjualan()\n    Dim baris As Long, akhir As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For baris = 2 To akhir - 1\n        If Cells(baris, 5).Value >= 500000 Then\n            Cells(baris, 6).Value = "Target tercapai"\n        Else\n            Cells(baris, 6).Value = "Perlu ditingkatkan"\n        End If\n    Next baris\nEnd Sub',
      hints: ['Bandingkan batas atas perulangan dengan baris terakhir data.', 'akhir sudah berisi nomor baris data terakhir; "akhir - 1" menghentikan perulangan satu baris lebih awal.', 'Ubah For baris = 2 To akhir - 1 menjadi For baris = 2 To akhir.'],
      solution: 'Option Explicit\n\nSub TandaiTargetPenjualan()\n    Dim baris As Long, akhir As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For baris = 2 To akhir\n        If Cells(baris, 5).Value >= 500000 Then\n            Cells(baris, 6).Value = "Target tercapai"\n        Else\n            Cells(baris, 6).Value = "Perlu ditingkatkan"\n        End If\n    Next baris\nEnd Sub',
      alts: ['Option Explicit\n\nSub TandaiTargetPenjualan()\n    Dim baris As Long\n    For baris = 2 To Cells(Rows.Count, 1).End(xlUp).Row\n        Cells(baris, 6).Value = IIf(Cells(baris, 5).Value >= 500000, "Target tercapai", "Perlu ditingkatkan")\n    Next baris\nEnd Sub'],
      uses: [{ label: 'Memakai If atau IIf', re: /\b(if|iif)\b/i }],
      misconceptions: [{ id: 'kurang-satu', re: /to\s+akhir\s*-\s*1/i, text: 'Perulangan berhenti satu baris lebih awal. Batas atas seharusnya akhir (baris data terakhir).' }],
      wrongs: [{ code: 'Option Explicit\n\nSub TandaiTargetPenjualan()\n    Dim baris As Long, akhir As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For baris = 2 To akhir - 1\n        If Cells(baris, 5).Value >= 500000 Then\n            Cells(baris, 6).Value = "Target tercapai"\n        Else\n            Cells(baris, 6).Value = "Perlu ditingkatkan"\n        End If\n    Next baris\nEnd Sub', tip: 'kurang-satu' }],
      quiz: { q: 'Data ada di baris 2 sampai 10. Perulangan yang memproses semuanya adalah…', options: ['For i = 2 To 9', 'For i = 2 To 10', 'For i = 1 To 10', 'For i = 3 To 10'], answer: 1, why: 'Batas atas harus baris terakhir data (10); baris 1 adalah judul.' },
      ...reuse('if-else'),
    },

    // ---------------- Prediksi keluaran ----------------
    {
      id: 'prediksi-byref', level: 4, kind: 'predict', title: 'Prediksi: ByVal atau ByRef?', topic: 'Parameter prosedur', minutes: 6,
      learn: [
        ['p', 'Parameter ByVal mengirim SALINAN nilai: perubahan di dalam prosedur tidak memengaruhi variabel pemanggil. Parameter ByRef (bawaan VBA) mengirim REFERENSI: perubahan di dalam prosedur ikut mengubah variabel pemanggil.'],
        ['code', 'Sub Naik(ByVal a As Long, ByRef b As Long)\n    a = a + 1\n    b = b + 1\nEnd Sub\n\nSub Coba()\n    Dim x As Long, y As Long\n    Naik x, y\n    MsgBox x & "," & y\nEnd Sub', 'Coba', 'Jalankan dan lihat sendiri'],
      ],
      task: 'Baca kode di bawah dan tebak apa yang ditampilkan MsgBox. Pilih jawabannya, lalu tekan "Jalankan" untuk membuktikannya di simulator.',
      entry: 'T',
      starter: 'Sub Tambah(ByVal a As Long, ByRef b As Long)\n    a = a + 10\n    b = b + 10\nEnd Sub\n\nSub T()\n    Dim x As Long, y As Long\n    x = 1: y = 1\n    Tambah x, y\n    MsgBox x & "," & y\nEnd Sub',
      predict: { output: '1,11' },
      hints: ['Cari tahu parameter mana yang ByVal dan mana yang ByRef.', 'Perubahan pada parameter ByVal tidak keluar dari prosedur.', 'x dikirim ByVal (tetap 1); y dikirim ByRef (menjadi 11).'],
      quiz: { q: 'Apa yang ditampilkan MsgBox?', options: ['1,1', '11,11', '1,11', '11,1'], answer: 2, why: 'x dikirim ByVal sehingga tetap 1; y dikirim ByRef sehingga ikut berubah menjadi 11.' },
      data: () => sheetData(CANON5),
    },
    {
      id: 'prediksi-dictionary', level: 6, kind: 'predict', title: 'Prediksi: perilaku Dictionary', topic: 'Dictionary: Exists dan pembacaan kunci', minutes: 8,
      learn: [
        ['p', 'Dua fakta Dictionary yang sering mengejutkan: (1) membaca d("kunci") untuk kunci yang belum ada MENAMBAHKAN kunci itu dengan nilai kosong; (2) d.Exists("kunci") tidak mengubah apa pun. Ekspresi dalam satu pernyataan dihitung dari kiri ke kanan.'],
      ],
      task: 'Tebak teks yang ditampilkan MsgBox, lalu buktikan dengan tombol "Jalankan".',
      entry: 'T',
      starter: 'Sub T()\n    Dim d As Object, k As Variant, s As String\n    Set d = CreateObject("Scripting.Dictionary")\n    d("a") = 1: d("b") = 2: d("a") = d("a") + 5\n    If d.Exists("c") Then s = "ada" Else s = "tidak"\n    s = s & " " & d("c") & d.Count\n    For Each k In d.Keys\n        s = s & " " & k & "=" & d(k)\n    Next k\n    MsgBox s\nEnd Sub',
      predict: { output: 'tidak 3 a=6 b=2 c=' },
      hints: ['Hitung nilai d("a") dulu: 1 lalu ditambah 5.', 'Exists("c") salah, tetapi setelah itu d("c") dibaca — apa efeknya pada Count?', 'Membaca d("c") menambahkan kunci c (kosong), sehingga Count = 3 dan perulangan juga memuat c.'],
      quiz: { q: 'Apa yang ditampilkan MsgBox?', options: ['ada 2 a=6 b=2', 'tidak 3 a=6 b=2 c=', 'tidak 2 a=6 b=2', 'tidak 3 a=1 b=2 c='], answer: 1, why: 'd("c") menambahkan kunci kosong: Count = 3 dan c muncul di perulangan dengan nilai kosong.' },
      data: () => sheetData(CANON5),
    },

    // ---------------- Susun baris (Parsons) ----------------
    {
      id: 'susun-for', level: 2, kind: 'parsons', title: 'Susun baris: perulangan For', topic: 'Urutan kode yang benar', minutes: 6,
      learn: [['p', 'Susun baris-baris kode berikut menjadi makro yang benar. Hati-hati: ada baris pengecoh yang tidak diperlukan. Cara kerja: tekan ▲/▼ untuk menggeser baris, dan "Buang" untuk menyingkirkan baris yang tidak dipakai.']],
      task: 'Susun baris menjadi makro HitungSemuaTotal yang mengisi kolom E (baris 2 sampai 6) dengan Jumlah × Harga Satuan. Dua baris adalah pengecoh.',
      entry: 'HitungSemuaTotal',
      parsons: { lines: [{ t: 'Option Explicit' }, { t: 'Sub HitungSemuaTotal()' }, { t: '    Dim baris As Long' }, { t: '    For baris = 1 To 6', d: true }, { t: '    For baris = 2 To 6' }, { t: '        Cells(baris, 5).Value = Cells(baris, 3).Value + Cells(baris, 4).Value', d: true }, { t: '        Cells(baris, 5).Value = Cells(baris, 3).Value * Cells(baris, 4).Value' }, { t: '    Next baris' }, { t: 'End Sub' }] },
      solution: 'Option Explicit\nSub HitungSemuaTotal()\n    Dim baris As Long\n    For baris = 2 To 6\n        Cells(baris, 5).Value = Cells(baris, 3).Value * Cells(baris, 4).Value\n    Next baris\nEnd Sub',
      hints: ['Urutan umum: deklarasi → pembuka prosedur → Dim → pembuka For → isi loop → Next → End Sub.', 'Dua pengecoh: For yang mulai dari baris 1 (baris judul) dan penjumlahan alih-alih perkalian.', 'Option Explicit, Sub, Dim, For baris = 2 To 6, Cells(...) * Cells(...), Next baris, End Sub.'],
      uses: [{ label: 'Memakai perulangan For', re: /\bfor\b[^\n]*\bto\b/i }],
      quiz: { q: 'Mengapa baris For baris = 1 To 6 salah di sini?', options: ['Baris 1 berisi judul kolom, bukan angka', 'Batas atas terlalu kecil', 'For tidak boleh mulai dari 1', 'Tidak ada yang salah'], answer: 0, why: 'Baris 1 adalah judul kolom; mengalikan teks menimbulkan Type mismatch.' },
      ...reuse('for-total'),
    },
    {
      id: 'susun-galat', level: 6, kind: 'parsons', title: 'Susun baris: penangan galat', topic: 'Urutan On Error, Exit Sub, label', minutes: 8,
      learn: [['p', 'Penangan galat punya urutan yang kaku: pasang On Error GoTo, kerjakan pekerjaan utama, Exit Sub, baru label penangan (Galat:), dan akhirnya Resume Next atau End Sub. Susun baris-baris berikut dengan benar.']],
      task: 'Susun menjadi makro BagiAman: kolom C = A / B per baris; bila baris bermasalah tulis "Error <nomor>" lalu lanjut. Dua baris adalah pengecoh.',
      entry: 'BagiAman',
      parsons: { lines: [{ t: 'Option Explicit' }, { t: 'Sub BagiAman()' }, { t: '    Dim i As Long, akhir As Long' }, { t: '    akhir = Cells(Rows.Count, 1).End(xlUp).Row' }, { t: '    On Error GoTo Galat' }, { t: '    For i = 2 To akhir' }, { t: '        Cells(i, 3).Value = Cells(i, 1).Value / Cells(i, 2).Value' }, { t: '    Next i' }, { t: '    Exit Sub' }, { t: 'Galat:' }, { t: '    Cells(i, 3).Value = "Error"', d: true }, { t: '    Cells(i, 3).Value = "Error " & Err.Number' }, { t: '    Resume', d: true }, { t: '    Resume Next' }, { t: 'End Sub' }] },
      solution: 'Option Explicit\nSub BagiAman()\n    Dim i As Long, akhir As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    On Error GoTo Galat\n    For i = 2 To akhir\n        Cells(i, 3).Value = Cells(i, 1).Value / Cells(i, 2).Value\n    Next i\n    Exit Sub\nGalat:\n    Cells(i, 3).Value = "Error " & Err.Number\n    Resume Next\nEnd Sub',
      hints: ['Pekerjaan utama (loop) lebih dulu, lalu Exit Sub, lalu label Galat:.', 'Resume mengulang baris yang gagal (bisa berputar tanpa akhir); Resume Next melanjutkan ke baris berikutnya.', 'Pesan harus memuat nomor error: "Error " & Err.Number.'],
      uses: [{ label: 'Memakai penanganan galat (On Error)', re: /\bon\s+error\b/i }],
      quiz: { q: 'Apa beda Resume dan Resume Next?', options: ['Tidak ada', 'Resume mengulang baris yang gagal; Resume Next lanjut ke baris sesudahnya', 'Resume Next menghentikan makro', 'Resume hanya untuk Function'], answer: 1, why: 'Resume mencoba baris yang gagal lagi; Resume Next melompatinya.' },
      ...reuse('galat'),
    },

    // ---------------- Refaktor ----------------
    {
      id: 'refaktor-select', level: 3, kind: 'refactor', title: 'Refaktor: dari If bertumpuk ke Select Case', topic: 'Menyederhanakan tanpa mengubah hasil', minutes: 10,
      learn: [
        ['p', 'Refaktor = memperbaiki struktur kode TANPA mengubah hasilnya. Rantai If…ElseIf yang membandingkan satu nilai berkali-kali lebih mudah dibaca bila diubah menjadi Select Case. Makro awal sudah benar; tugas Anda membuatnya lebih rapi, dan hasilnya harus tetap sama.'],
      ],
      task: 'Makro TentukanZona di bawah sudah menghasilkan zona yang benar tetapi memakai rantai If/ElseIf yang panjang. Ubah menjadi Select Case (satu Case boleh memuat beberapa nilai dengan koma) tanpa mengubah hasil, dan hilangkan semua ElseIf.',
      entry: 'TentukanZona',
      starter: 'Option Explicit\n\nSub TentukanZona()\n    Dim baris As Long, akhir As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For baris = 2 To akhir\n        If Cells(baris, 1).Value = "Jabodetabek" Then\n            Cells(baris, 7).Value = "Zona 1"\n        ElseIf Cells(baris, 1).Value = "Jawa Barat" Or Cells(baris, 1).Value = "Jawa Tengah" Or Cells(baris, 1).Value = "Jawa Timur" Then\n            Cells(baris, 7).Value = "Zona 2"\n        ElseIf Cells(baris, 1).Value = "Bali" Or Cells(baris, 1).Value = "Sumatera Utara" Then\n            Cells(baris, 7).Value = "Zona 3"\n        Else\n            Cells(baris, 7).Value = "Zona 4"\n        End If\n    Next baris\nEnd Sub',
      hints: ['Nilai yang dibandingkan selalu sama: Cells(baris, 1).Value. Jadikan itu ekspresi Select Case.', 'Kondisi dengan Or antar-teks menjadi satu Case dengan koma: Case "Jawa Barat", "Jawa Tengah", "Jawa Timur".', 'Select Case Cells(baris, 1).Value → Case "Jabodetabek" / Case "Jawa Barat", … / Case "Bali", … / Case Else → End Select'],
      solution: 'Option Explicit\n\nSub TentukanZona()\n    Dim baris As Long, akhir As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For baris = 2 To akhir\n        Select Case Cells(baris, 1).Value\n            Case "Jabodetabek"\n                Cells(baris, 7).Value = "Zona 1"\n            Case "Jawa Barat", "Jawa Tengah", "Jawa Timur"\n                Cells(baris, 7).Value = "Zona 2"\n            Case "Bali", "Sumatera Utara"\n                Cells(baris, 7).Value = "Zona 3"\n            Case Else\n                Cells(baris, 7).Value = "Zona 4"\n        End Select\n    Next baris\nEnd Sub',
      alts: ['Option Explicit\n\nSub TentukanZona()\n    Dim baris As Long, akhir As Long, z As String\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For baris = 2 To akhir\n        Select Case Cells(baris, 1).Value\n            Case "Jabodetabek": z = "Zona 1"\n            Case "Jawa Barat", "Jawa Tengah", "Jawa Timur": z = "Zona 2"\n            Case "Bali", "Sumatera Utara": z = "Zona 3"\n            Case Else: z = "Zona 4"\n        End Select\n        Cells(baris, 7).Value = z\n    Next baris\nEnd Sub'],
      uses: [{ label: 'Memakai Select Case', re: /\bselect\s+case\b/i }],
      forbid: [{ label: 'Rantai ElseIf', re: /\belseif\b/i }],
      misconceptions: [{ id: 'masih-elseif', re: /\belseif\b/i, text: 'Masih ada ElseIf. Ganti seluruh rantai If/ElseIf dengan Select Case.' }],
      wrongs: [{ code: 'Option Explicit\n\nSub TentukanZona()\n    Dim baris As Long, akhir As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    For baris = 2 To akhir\n        If Cells(baris, 1).Value = "Jabodetabek" Then\n            Cells(baris, 7).Value = "Zona 1"\n        ElseIf Cells(baris, 1).Value = "Bali" Then\n            Cells(baris, 7).Value = "Zona 3"\n        Else\n            Cells(baris, 7).Value = "Zona 4"\n        End If\n    Next baris\nEnd Sub', tip: 'masih-elseif' }],
      quiz: { q: 'Apa syarat utama sebuah refaktor?', options: ['Kode menjadi lebih pendek', 'Hasil program tidak berubah', 'Memakai fitur baru', 'Menghapus komentar'], answer: 1, why: 'Refaktor memperbaiki struktur tanpa mengubah perilaku/hasil.' },
      ...reuse('select-case'),
    },
    {
      id: 'refaktor-with-const', level: 6, kind: 'refactor', title: 'Refaktor: With dan Const', topic: 'Menghapus pengulangan dan angka ajaib', minutes: 10,
      learn: [
        ['p', 'Dua perapian umum: With…End With menghapus pengulangan objek yang sama, dan Const memberi nama pada "angka ajaib" (angka yang artinya tidak jelas) sehingga cukup diubah di satu tempat. Const hanya boleh berisi nilai tetap; fungsi seperti RGB() tidak boleh dipakai di Const.'],
      ],
      task: 'RapikanLaporan di bawah sudah benar. Refaktor: (1) bungkus pengaturan judul A1:F1 dalam With … End With; (2) ganti angka 500000 dengan konstanta bernama TARGET. Hasil di lembar kerja harus tetap sama.',
      entry: 'RapikanLaporan',
      starter: 'Option Explicit\n\nSub RapikanLaporan()\n    Dim baris As Long, akhir As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    Range("A1:F1").Font.Bold = True\n    Range("A1:F1").Interior.Color = RGB(221, 235, 247)\n    Range("E2:E" & akhir).NumberFormat = "#,##0"\n    For baris = 2 To akhir\n        If Cells(baris, 5).Value >= 500000 Then\n            Range(Cells(baris, 1), Cells(baris, 6)).Interior.Color = RGB(255, 235, 156)\n        End If\n    Next baris\nEnd Sub',
      hints: ['Letakkan Const TARGET As Long = 500000 di bagian atas modul (di luar prosedur).', 'With Range("A1:F1") … .Font.Bold = True … .Interior.Color = RGB(…) … End With.', 'Ganti 500000 di dalam If menjadi TARGET.'],
      solution: 'Option Explicit\n\nConst TARGET As Long = 500000\n\nSub RapikanLaporan()\n    Dim baris As Long, akhir As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    With Range("A1:F1")\n        .Font.Bold = True\n        .Interior.Color = RGB(221, 235, 247)\n    End With\n    Range("E2:E" & akhir).NumberFormat = "#,##0"\n    For baris = 2 To akhir\n        If Cells(baris, 5).Value >= TARGET Then\n            Range(Cells(baris, 1), Cells(baris, 6)).Interior.Color = RGB(255, 235, 156)\n        End If\n    Next baris\nEnd Sub',
      alts: ['Option Explicit\n\nConst TARGET As Long = 500000\n\nSub RapikanLaporan()\n    Dim baris As Long, akhir As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    With Range("A1:F1")\n        .Font.Bold = True\n        .Interior.Color = RGB(221, 235, 247)\n    End With\n    Range("E2:E" & akhir).NumberFormat = "#,##0"\n    For baris = 2 To akhir\n        If Cells(baris, 5).Value >= TARGET Then\n            With Range(Cells(baris, 1), Cells(baris, 6))\n                .Interior.Color = RGB(255, 235, 156)\n            End With\n        End If\n    Next baris\nEnd Sub'],
      uses: [{ label: 'Memakai With … End With', re: /\bwith\b/i }, { label: 'Memakai konstanta (Const)', re: /\bconst\b/i }],
      forbid: [{ label: 'Angka 500000 ditulis langsung', re: /^(?!\s*const\b).*500000/im }],
      misconceptions: [{ id: 'angka-ajaib', re: /^(?!\s*const\b).*500000/im, text: 'Angka 500000 (batas target) masih ditulis langsung. Beri nama: Const TARGET As Long = 500000, lalu pakai TARGET.' }],
      wrongs: [{ code: 'Option Explicit\n\nSub RapikanLaporan()\n    Dim baris As Long, akhir As Long\n    akhir = Cells(Rows.Count, 1).End(xlUp).Row\n    With Range("A1:F1")\n        .Font.Bold = True\n        .Interior.Color = RGB(221, 235, 247)\n    End With\n    Range("E2:E" & akhir).NumberFormat = "#,##0"\n    For baris = 2 To akhir\n        If Cells(baris, 5).Value >= 500000 Then Range(Cells(baris, 1), Cells(baris, 6)).Interior.Color = RGB(255, 235, 156)\n    Next baris\nEnd Sub', tip: 'angka-ajaib' }],
      quiz: { q: 'Apa itu "angka ajaib" (magic number)?', options: ['Angka acak', 'Angka tanpa nama yang artinya tidak jelas di dalam kode', 'Angka di atas 1000', 'Nomor baris'], answer: 1, why: 'Angka seperti 500000 yang muncul tanpa penjelasan; beri nama agar maksudnya jelas dan mudah diubah.' },
      ...reuse('kasus-format'),
    },
  ]);
})(typeof globalThis !== 'undefined' ? globalThis : this);
