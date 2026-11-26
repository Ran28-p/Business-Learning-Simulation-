/* lessons/level-1.js — pelajaran Level 1. Didaftarkan ke VBALessons lewat register(). Lihat docs/PANDUAN-PELAJARAN-VBA.md. */
(function (g) {
  'use strict';
  const { pick, between, total, randRows, tiered, withTotals, sheetData, sizeOf, dataRows, cellsFor, komisiOf, zonaOf, rgb, pph, fixedRng, CANON5, CANON7, HEAD, PRODUCTS, REGIONS } = g.VBALessons.helpers;

  g.VBALessons.register([
    {
      id: 'sapa', level: 1, title: 'Mengenal struktur makro', topic: 'Sub & MsgBox', minutes: 5,
      learn: [
        ['p', 'Makro VBA adalah rangkaian instruksi yang dijalankan Excel. Setiap makro ditulis di dalam prosedur: dimulai dengan Sub NamaProsedur(), diisi perintah, lalu ditutup End Sub.'],
        ['code', 'Sub Halo()\n    MsgBox "Halo dari VBA!"\nEnd Sub', 'Halo', 'Contoh paling sederhana'],
        ['p', 'MsgBox menampilkan kotak pesan. Teks selalu ditulis di antara tanda kutip ganda lurus ("...").'],
        ['tip', 'Nama perintah VBA tidak membedakan huruf besar/kecil (msgbox = MsgBox), tetapi isi teks harus persis sama — "Halo" tidak sama dengan "halo".'],
        ['warn', 'Jika menyalin kode dari dokumen, pastikan tanda kutip lurus ", bukan kutip lengkung “ ”. Kutip lengkung menyebabkan error.'],
      ],
      task: 'Buat prosedur SapaPengguna yang menampilkan kotak pesan berisi tepat: Selamat belajar VBA!',
      entry: 'SapaPengguna', starter: 'Sub SapaPengguna()\n    \nEnd Sub',
      hints: ['Perintah untuk menampilkan pesan adalah MsgBox, diikuti teks dalam tanda kutip.', 'Isi di antara Sub dan End Sub dengan satu baris MsgBox.', 'MsgBox "Selamat belajar VBA!"'],
      solution: 'Sub SapaPengguna()\n    MsgBox "Selamat belajar VBA!"\nEnd Sub',
      alts: ['Sub SapaPengguna()\n    MsgBox ("Selamat belajar VBA!")\nEnd Sub'],
      misconceptions: [{ id: 'tanpa-kutip', re: /msgbox\s+[A-Za-z]/i, text: 'Teks pesan harus diapit tanda kutip ganda: MsgBox "…".' }],
      wrongs: [{ code: 'Sub SapaPengguna()\n    MsgBox Selamat belajar VBA!\nEnd Sub', tip: 'tanpa-kutip' }, { code: 'Sub SapaPengguna()\n    MsgBox "selamat belajar vba!"\nEnd Sub' }],
      quiz: { q: 'Kata apa yang menutup sebuah prosedur Sub?', options: ['End Sub', 'Exit', 'Next', 'Loop'], answer: 0, why: 'Setiap Sub harus ditutup dengan End Sub. Next dan Loop menutup perulangan.' },
      data: (rng, vis) => sheetData(CANON5),
      expect: () => ({ messages: ['Selamat belajar VBA!'], cells: {} }),
    },
    {
      id: 'variabel', level: 1, title: 'Variabel & tipe data', topic: 'Dim, tipe data, &', minutes: 8,
      learn: [
        ['p', 'Variabel adalah "kotak bernama" untuk menyimpan nilai sementara. Deklarasikan dengan Dim nama As Tipe. Tipe yang paling sering dipakai: Long (bilangan bulat), Double (desimal), String (teks), Boolean (True/False).'],
        ['code', 'Sub HitungLuas()\n    Dim panjang As Long, lebar As Long\n    panjang = 8\n    lebar = 5\n    MsgBox "Luas: " & panjang * lebar\nEnd Sub', 'HitungLuas', 'Dua variabel dan satu hasil'],
        ['p', 'Operator & menggabungkan teks dengan nilai lain. Operator + hanya aman untuk angka: "5" + 3 menghasilkan 8, sedangkan "abc" + 3 menimbulkan error Type mismatch.'],
        ['tip', 'Tulis Option Explicit di baris paling atas. VBA lalu menolak variabel yang belum dideklarasikan, sehingga salah ketik nama variabel langsung ketahuan.'],
        ['warn', 'Tipe Integer hanya muat sampai 32.767. Untuk uang atau jumlah besar gunakan Long atau Double.'],
      ],
      task: 'Buat HitungTotalBayar: deklarasikan jumlah, harga, dan total sebagai Long; isi jumlah = 3 dan harga = 125000; hitung total; lalu tampilkan pesan: Total bayar: 375000',
      entry: 'HitungTotalBayar', starter: 'Option Explicit\n\nSub HitungTotalBayar()\n    \nEnd Sub',
      hints: ['Mulai dengan tiga baris Dim ... As Long, lalu isi nilainya dengan tanda =.', 'total = jumlah * harga. Pesan digabung dengan &: "Total bayar: " & total', 'Dim jumlah As Long, harga As Long, total As Long → jumlah = 3 → harga = 125000 → total = jumlah * harga → MsgBox "Total bayar: " & total'],
      solution: 'Option Explicit\n\nSub HitungTotalBayar()\n    Dim jumlah As Long\n    Dim harga As Long\n    Dim total As Long\n    jumlah = 3\n    harga = 125000\n    total = jumlah * harga\n    MsgBox "Total bayar: " & total\nEnd Sub',
      uses: [{ label: 'Mendeklarasikan variabel dengan Dim', re: /\bdim\b/i }],
      alts: ['Option Explicit\n\nSub HitungTotalBayar()\n    Dim jumlah As Long, harga As Long, total As Long\n    jumlah = 3: harga = 125000\n    total = jumlah * harga\n    MsgBox "Total bayar: " & CStr(total)\nEnd Sub'],
      misconceptions: [{ id: 'plus-teks', re: /""\s*\+|\+\s*""/, text: 'Untuk menggabung teks dengan angka gunakan &, bukan +.' }],
      wrongs: [{ code: 'Option Explicit\n\nSub HitungTotalBayar()\n    Dim total As Long\n    total = 3 * 125000\n    MsgBox "Total bayar: " + total\nEnd Sub', tip: 'plus-teks' }],
      quiz: { q: 'Apa yang terjadi pada Dim x As Integer lalu x = 40000?', options: ['x bernilai 40000', 'Error Overflow', 'x dibulatkan jadi 32767', 'Error Syntax'], answer: 1, why: 'Integer hanya sampai 32.767, sehingga muncul Run-time error 6: Overflow. Pakai Long.' },
      data: () => sheetData(CANON5),
      expect: () => ({ messages: ['Total bayar: 375000'], cells: {} }),
    },
    {
      id: 'sel-dasar', level: 1, title: 'Membaca dan menulis sel', topic: 'Range & Cells', minutes: 8,
      learn: [
        ['p', 'Excel diakses lewat objek Range. Range("E2").Value membaca atau menulis nilai sel E2. Cells(baris, kolom) merujuk sel yang sama dengan angka: Cells(2, 5) adalah E2 (kolom A=1, B=2, … E=5).'],
        ['code', 'Sub IsiCatatan()\n    Range("H2").Value = "Dicek"\n    Cells(3, 8).Value = Cells(2, 3).Value + 100\nEnd Sub', 'IsiCatatan', 'Tulis teks dan hasil hitungan (lihat kolom H pada Buku Kerja)'],
        ['p', 'Sel di sisi kiri tanda = menerima nilai; sel di sisi kanan dibaca. Hasil perhitungan boleh langsung ditulis ke sel lain.'],
        ['tip', 'Klik sel mana pun di Buku Kerja untuk melihat alamatnya, persis seperti Name Box dan Formula Bar di Excel.'],
      ],
      task: 'Buat HitungTotalBarisPertama: kalikan Jumlah (C2) dengan Harga Satuan (D2) lalu tulis hasilnya ke Total (E2). Kode diuji dengan data lain, jadi jangan menulis angkanya langsung.',
      entry: 'HitungTotalBarisPertama', starter: 'Sub HitungTotalBarisPertama()\n    \' Kalikan C2 dengan D2, tulis ke E2\n    \nEnd Sub',
      hints: ['Gunakan satu baris penugasan: sel tujuan di kiri "=", rumus di kanan.', 'Range("E2").Value = Range("C2").Value * Range("D2").Value', 'Boleh juga Cells(2, 5).Value = Cells(2, 3).Value * Cells(2, 4).Value'],
      solution: 'Sub HitungTotalBarisPertama()\n    Range("E2").Value = Range("C2").Value * Range("D2").Value\nEnd Sub',
      alts: ['Sub HitungTotalBarisPertama()\n    Cells(2, 5).Value = Cells(2, 3).Value * Cells(2, 4).Value\nEnd Sub'],
      misconceptions: [{ id: 'angka-langsung', re: /\.value\s*=\s*\d+\s*$/im, text: 'Jangan menulis angkanya langsung; hitung dari sel C2 dan D2 supaya benar untuk data lain.' }],
      wrongs: [{ code: 'Sub HitungTotalBarisPertama()\n    Range("E2").Value = 375000\nEnd Sub', tip: 'angka-langsung' }],
      quiz: { q: 'Cells(2, 4) merujuk ke sel…', options: ['B4', 'D2', 'D4', 'B2'], answer: 1, why: 'Cells(baris, kolom): baris 2, kolom ke-4 (D) → D2.' },
      data: (rng, vis) => sheetData(vis ? CANON5 : randRows(rng, 5)),
      expect: (spec) => ({ cells: { 'Data!E2': total(dataRows(spec)[0]) } }),
    },
    {
      id: 'inputbox', level: 1, title: 'Bertanya kepada pengguna', topic: 'InputBox', minutes: 8,
      learn: [
        ['p', 'InputBox menampilkan kotak isian dan mengembalikan apa yang diketik pengguna sebagai teks (String). Karena berbentuk teks, ubah dulu menjadi angka dengan CDbl() atau Val() sebelum dihitung.'],
        ['code', 'Sub SapaNama()\n    Dim nama As String\n    nama = InputBox("Siapa nama Anda?")\n    MsgBox "Halo, " & nama & "!"\nEnd Sub', 'SapaNama', 'Browser akan menampilkan kotak isian bawaan'],
        ['p', 'MsgBox juga bisa dipakai untuk bertanya: MsgBox("Lanjut?", vbYesNo) mengembalikan vbYes atau vbNo.'],
        ['tip', 'Pada pengujian otomatis, jawaban InputBox diisi oleh sistem — kode Anda tetap harus bekerja untuk angka yang berbeda-beda.'],
      ],
      task: 'Buat TerapkanDiskon: tanyakan persentase diskon lewat InputBox, lalu tulis harga setelah diskon ke E2, yaitu Harga Satuan (D2) dikurangi diskon persen tersebut.',
      entry: 'TerapkanDiskon', starter: 'Option Explicit\n\nSub TerapkanDiskon()\n    Dim diskon As Double\n    \n    \nEnd Sub',
      hints: ['Simpan hasil InputBox ke variabel, diubah dengan CDbl agar menjadi angka.', 'Harga akhir = D2 * (100 - diskon) / 100, ditulis ke Range("E2").Value.', 'diskon = CDbl(InputBox("Diskon (%)")) lalu Range("E2").Value = Range("D2").Value * (100 - diskon) / 100'],
      solution: 'Option Explicit\n\nSub TerapkanDiskon()\n    Dim diskon As Double\n    diskon = CDbl(InputBox("Masukkan diskon (%)"))\n    Range("E2").Value = Range("D2").Value * (100 - diskon) / 100\nEnd Sub',
      uses: [{ label: 'Memakai InputBox', re: /\binputbox\b/i }],
      alts: ['Option Explicit\n\nSub TerapkanDiskon()\n    Dim d As Double\n    d = Val(InputBox("Diskon (%)"))\n    Cells(2, 5).Value = Cells(2, 4).Value - Cells(2, 4).Value * d / 100\nEnd Sub'],
      misconceptions: [{ id: 'lupa-persen', re: /\(\s*1\s*-\s*diskon\s*\)/i, text: 'Diskon dimasukkan dalam persen (mis. 10), bukan pecahan: bagi 100 dulu.' }],
      wrongs: [{ code: 'Option Explicit\n\nSub TerapkanDiskon()\n    Dim diskon As Double\n    diskon = CDbl(InputBox("Diskon (%)"))\n    Range("E2").Value = Range("D2").Value * (1 - diskon)\nEnd Sub', tip: 'lupa-persen' }],
      quiz: { q: 'InputBox mengembalikan nilai bertipe…', options: ['Long', 'Double', 'String (teks)', 'Boolean'], answer: 2, why: 'Selalu teks. Ubah dengan CDbl/CLng/Val bila ingin menghitung.' },
      data: (rng, vis) => {
        const pct = vis ? 10 : pick(rng, [5, 15, 20, 25, 30]);
        const spec = sheetData(vis ? CANON5 : randRows(rng, 5)); spec.inputs = [String(pct)]; spec.pct = pct; return spec;
      },
      expect: (spec) => ({ cells: { 'Data!E2': dataRows(spec)[0][3] * (100 - spec.pct) / 100 } }),
    },
  ]);
})(typeof globalThis !== 'undefined' ? globalThis : this);
