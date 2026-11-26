/* vba-placement.js — tes penempatan 12 soal (2 per level 1–6) dan rekomendasi titik mulai.
 * Soal bertanda `code` dijalankan oleh tes Node untuk memastikan kunci jawaban benar (output harus sama dengan opsi benar).
 * Aturan jalur belajar ada di recommend(): ubah di sini bila urutan pembelajaran berbeda. */
(function (g) {
  'use strict';
  const T = (body) => `Sub T()\n${body}\nEnd Sub`;
  const QUESTIONS = [
    { id: 'p1a', level: 1, q: 'Apa yang ditampilkan makro ini?', code: T('    Dim a As Long\n    a = 3\n    MsgBox "Hasil: " & a * 2'), output: 'Hasil: 6', options: ['Hasil: 6', 'Hasil: 3', 'Hasil: a * 2', 'Error'], answer: 0, why: 'a * 2 dihitung dulu (6), lalu digabung dengan teks lewat &.' },
    { id: 'p1b', level: 1, q: 'Tipe data mana yang tepat untuk angka berkoma seperti 12,75?', options: ['Long', 'Double', 'Boolean', 'Byte'], answer: 1, why: 'Double menyimpan bilangan desimal; Long hanya bilangan bulat.' },
    { id: 'p2a', level: 2, q: 'Berapa yang ditampilkan?', code: T('    Dim i As Long, s As Long\n    For i = 1 To 10 Step 3\n        s = s + i\n    Next i\n    MsgBox s'), output: '22', options: ['55', '22', '12', '10'], answer: 1, why: 'i bernilai 1, 4, 7, 10 → jumlahnya 22.' },
    { id: 'p2b', level: 2, q: 'Cells(Rows.Count, 1).End(xlUp).Row dipakai untuk…', options: ['Menghapus kolom A', 'Mencari baris terakhir yang terisi di kolom A', 'Menghitung jumlah kolom', 'Pindah ke baris pertama'], answer: 1, why: 'Dari dasar kolom A naik sampai bertemu sel terisi: baris terakhir data.' },
    { id: 'p3a', level: 3, q: 'Apa hasilnya?', code: T('    Dim x As Long\n    x = 7\n    Select Case x\n        Case Is < 5\n            MsgBox "kecil"\n        Case 5 To 9\n            MsgBox "sedang"\n        Case Else\n            MsgBox "besar"\n    End Select'), output: 'sedang', options: ['kecil', 'sedang', 'besar', 'Tidak ada pesan'], answer: 1, why: '7 berada di rentang 5 sampai 9.' },
    { id: 'p3b', level: 3, q: 'Hasil dari True Or False And False adalah…', code: T('    MsgBox True Or False And False'), output: 'True', options: ['True', 'False', 'Error', 'Tergantung'], answer: 0, why: 'And dihitung lebih dulu: False And False = False; True Or False = True.' },
    { id: 'p4a', level: 4, q: 'Apa yang ditampilkan?', code: `Function Dua(x As Long) As Long\n    Dua = x * 2\nEnd Function\n${T('    MsgBox Dua(Dua(3))')}`, output: '12', options: ['6', '12', '9', 'Error'], answer: 1, why: 'Dua(3)=6, lalu Dua(6)=12.' },
    { id: 'p4b', level: 4, q: 'UBound(Split("a,b,c", ",")) menghasilkan…', code: T('    MsgBox UBound(Split("a,b,c", ","))'), output: '2', options: ['3', '2', '1', 'Error'], answer: 1, why: 'Split menghasilkan larik berindeks 0: indeks tertinggi = 2.' },
    { id: 'p5a', level: 5, q: 'Mengapa If IsNumeric(x) And x > 0 bisa Type mismatch bila x = "dua"?', options: ['IsNumeric salah', 'VBA tetap menghitung x > 0 (tidak short-circuit)', 'And hanya untuk teks', 'x > 0 selalu benar'], answer: 1, why: 'Kedua sisi And selalu dihitung, jadi teks dibandingkan dengan angka.' },
    { id: 'p5b', level: 5, q: 'Apa hasilnya? (VBA Round memakai pembulatan bankir)', code: T('    MsgBox Round(12.5) & " " & Round(13.5)'), output: '12 14', options: ['13 14', '12 14', '12 13', '13 13'], answer: 1, why: 'Angka tepat setengah dibulatkan ke genap terdekat: 12,5 → 12 dan 13,5 → 14.' },
    { id: 'p6a', level: 6, q: 'Apa yang tampil?', code: T('    On Error GoTo Galat\n    MsgBox 1 / 0\n    Exit Sub\nGalat:\n    MsgBox "Galat " & Err.Number'), output: 'Galat 11', options: ['Galat 11', '0', 'Galat 13', 'Tidak ada'], answer: 0, why: 'Pembagian dengan nol adalah error 11, ditangkap penangan Galat.' },
    { id: 'p6b', level: 6, q: 'Berapa d.Count?', code: T('    Dim d As Object\n    Set d = CreateObject("Scripting.Dictionary")\n    d("a") = 1\n    Dim x As Variant\n    x = d("b")\n    MsgBox d.Count'), output: '2', options: ['1', '2', '0', 'Error'], answer: 1, why: 'Membaca kunci yang belum ada pada Dictionary justru menambahkannya.' },
  ];

  // answers: { [questionId]: indeks opsi }. Mulai dari level pertama yang benar < 2; semua benar => level 6.
  function recommend(answers, lessons) {
    const perLevel = {};
    for (const q of QUESTIONS) { perLevel[q.level] = perLevel[q.level] || { ok: 0, n: 0 }; perLevel[q.level].n++; if (answers[q.id] === q.answer) perLevel[q.level].ok++; }
    let level = 6;
    for (let l = 1; l <= 6; l++) if (perLevel[l].ok < perLevel[l].n) { level = l; break; }
    const first = lessons.filter((x) => x.level === level)[0] || lessons[0];
    const total = QUESTIONS.filter((q) => answers[q.id] === q.answer).length;
    return { level, lessonId: first ? first.id : null, correct: total, of: QUESTIONS.length, perLevel };
  }
  g.VBAPlacement = { QUESTIONS, recommend };
})(typeof globalThis !== 'undefined' ? globalThis : this);
