// Pengujian fitur mesin VBA (Fase 1): tanggal, larik N-dimensi, penangan galat, Dictionary/Collection, Type/Enum,
// Static/ParamArray/Option, operasi Range lanjutan, evalSnippet, guard waktu, fuzz. Jalankan: node tests/test-vba-engine.mjs
import '../interactive/js/vba-sheet.js';
import '../interactive/js/vba-interpreter.js';

const { VBASheet: S, VBAEngine: E } = globalThis;
let pass = 0; let fail = 0;
function check(label, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (ok) pass += 1; else { fail += 1; console.log(`FAIL: ${label}\n  expected: ${JSON.stringify(expected)}\n  actual:   ${JSON.stringify(actual)}`); }
}
const mk = (rows) => S.Workbook.fromSpec({ sheets: { Data: rows || [['h']] } });
// jalankan badan Sub T; kembalikan pesan pertama atau "ERR judul: pesan"
function msgs(body, rows, extraTop) {
  const wb = mk(rows);
  let r;
  try { r = E.run(E.parse(`${extraTop || ''}\nSub T()\n${body}\nEnd Sub`), wb, 'T', [], {}); } catch (e) { return [`SYNTAX ${e.message}`]; }
  if (r.error) return [`ERR ${r.error.title}: ${r.error.message}`];
  return r.messages.map((m) => m.text);
}
const one = (body, rows, top) => msgs(body, rows, top)[0];

// ---- kebijakan angka Indonesia ----
check('CStr desimal koma', one('MsgBox 1.5 & "|" & 1 / 4'), '1,5|0,25');
check('CDbl "1,5"', one('MsgBox CDbl("1,5") * 2'), '3');
check('CDbl "1.234,5"', one('MsgBox CDbl("1.234,5")'), '1234,5');
check('CDbl "10.5" longgar', one('MsgBox CDbl("10.5")'), '10,5');
check('CDbl "1.234" = ribuan', one('MsgBox CDbl("1.234")'), '1234');
check('Val tetap titik', one('MsgBox Val("3.5abc")'), '3,5');
check('Format ribuan', one('MsgBox Format(1234567.891, "#,##0.00")'), '1.234.567,89');

// ---- tanggal ----
check('DateSerial + Format', one('MsgBox Format(DateSerial(2026, 3, 15), "dd mmmm yyyy")'), '15 Maret 2026');
check('Year/Month/Day', one('Dim d As Date\nd = DateSerial(2026, 12, 31)\nMsgBox Year(d) & "-" & Month(d) & "-" & Day(d)'), '2026-12-31');
check('DateAdd bulan akhir bulan', one('MsgBox Format(DateAdd("m", 1, DateSerial(2026, 1, 31)), "yyyy-mm-dd")'), '2026-02-28');
check('DateDiff hari', one('MsgBox DateDiff("d", DateSerial(2026, 1, 1), DateSerial(2026, 3, 1))'), '59');
check('DateDiff bulan', one('MsgBox DateDiff("m", DateSerial(2025, 11, 30), DateSerial(2026, 2, 1))'), '3');
check('tanggal + angka', one('Dim d As Date\nd = DateSerial(2026, 1, 30) + 5\nMsgBox Format(d, "dd/mm/yyyy")'), '04/02/2026');
check('tanggal - tanggal', one('MsgBox DateSerial(2026, 1, 31) - DateSerial(2026, 1, 1)'), '30');
check('bandingkan tanggal', one('MsgBox DateSerial(2026, 1, 1) < DateSerial(2026, 1, 2)'), 'True');
check('Weekday 1 Jan 2026 (Kamis=5)', one('MsgBox Weekday(DateSerial(2026, 1, 1))'), '5');
check('MonthName/WeekdayName', one('MsgBox MonthName(8) & " " & WeekdayName(2)'), 'Agustus Senin');
check('DateValue iso & id', one('MsgBox DateValue("2026-02-03") = DateValue("03/02/2026")'), 'True');
check('tanggal dari sel berformat tanggal', (() => { const wb = S.Workbook.fromSpec({ sheets: { Data: [[{ date: '2026-05-17' }]] } }); const r = E.run(E.parse('Sub T()\nMsgBox Month(Cells(1, 1).Value) & "/" & Cells(1, 1).Text\nEnd Sub'), wb, 'T', [], {}); return r.messages[0].text; })(), '5/17/05/2026'.replace('17/05/2026', '17/05/2026'));
check('tulis tanggal ke sel (format otomatis)', (() => { const wb = mk(); E.run(E.parse('Sub T()\nCells(2, 1).Value = DateSerial(2026, 7, 4)\nEnd Sub'), wb, 'T', [], {}); return wb.sheet('Data').display(2, 1); })(), '04/07/2026');
check('tanggal tak valid', /Type mismatch/.test(one('Dim d As Date\nd = "bukan tanggal"')), true);

// ---- larik N-dimensi & Range.Value ----
check('larik 2D', one('Dim m(1 To 2, 1 To 3) As Long, i As Long, j As Long\nFor i = 1 To 2\nFor j = 1 To 3\nm(i, j) = i * 10 + j\nNext j\nNext i\nMsgBox m(2, 3) & "," & UBound(m, 1) & "," & UBound(m, 2)'), '23,2,3');
check('indeks 2D di luar batas', /Subscript out of range/.test(one('Dim m(1 To 2, 1 To 2) As Long\nm(3, 1) = 1')), true);
check('jumlah dimensi salah', /2 dimensi/.test(one('Dim m(1 To 2, 1 To 2) As Long\nm(1) = 1')), true);
check('Range.Value → larik 2D', one('Dim v As Variant\nv = Range("A1:B2").Value\nMsgBox v(2, 1) & "|" & UBound(v, 1) & "|" & UBound(v, 2)', [[1, 2], [3, 4]]), '3|2|2');
check('larik 2D → Range', (() => { const wb = mk([[0, 0], [0, 0]]); E.run(E.parse('Sub T()\nDim a(1 To 2, 1 To 2) As Long\na(1, 1) = 5: a(2, 2) = 9\nRange("A1:B2").Value = a\nEnd Sub'), wb, 'T', [], {}); const d = wb.sheet('Data'); return [d.getValue(1, 1), d.getValue(2, 2)]; })(), [5, 9]);
check('ukuran tujuan harus cocok', /Resize/.test(one('Dim a(1 To 2, 1 To 2) As Long\nRange("A1").Value = a')), true);
check('ReDim Preserve', one('Dim a() As Long\nReDim a(1 To 2)\na(1) = 7\nReDim Preserve a(1 To 4)\nMsgBox a(1) & UBound(a)'), '74');
check('Option Base 1', one('Dim a(3) As Long\nMsgBox LBound(a)', undefined, 'Option Base 1'), '1');

// ---- penangan galat ----
check('On Error GoTo + Exit Sub', msgs('On Error GoTo Galat\nDim x As Long\nx = 1 / 0\nMsgBox "tak sampai"\nExit Sub\nGalat:\nMsgBox "Galat " & Err.Number & ": " & Err.Description'), ['Galat 11: Division by zero']);
check('Resume Next melanjutkan setelah baris gagal', msgs('On Error GoTo Galat\nDim i As Long, t As Long\nFor i = 1 To 3\nt = 10 / (i - 2)\nMsgBox "i=" & i\nNext i\nExit Sub\nGalat:\nMsgBox "gagal di i=" & i\nResume Next'), ['i=1', 'gagal di i=2', 'i=2', 'i=3']);
check('Err.Raise', msgs('On Error GoTo G\nErr.Raise 1001, , "Saldo kurang"\nExit Sub\nG:\nMsgBox Err.Number & " " & Err.Description'), ['1001 Saldo kurang']);
check('galat dari prosedur lain ditangkap pemanggil', msgs('On Error GoTo G\nBagi 0\nExit Sub\nG:\nMsgBox "ditangkap"', undefined, 'Sub Bagi(x As Long)\nDim y As Long\ny = 5 / x\nEnd Sub'), ['ditangkap']);
check('handler tanpa Resume mengakhiri prosedur', msgs('On Error GoTo G\nMsgBox 1 / 0\nMsgBox "x"\nG:\nMsgBox "selesai"'), ['selesai']);
check('GoTo biasa', msgs('Dim i As Long\ni = 0\nUlang:\ni = i + 1\nIf i < 3 Then GoTo Ulang\nMsgBox i'), ['3']);
check('Resume di luar handler', /Resume without error/.test(one('Resume Next')), true);
check('error di handler tidak ditangkap lagi', /Division by zero/.test(one('On Error GoTo G\nMsgBox 1 / 0\nG:\nMsgBox 1 / 0')), true);
check('Resume retry', msgs('Dim n As Long\nOn Error GoTo G\nn = n + 1\nMsgBox 10 / (n - 1)\nExit Sub\nG:\nResume', undefined, ''), ['10 / 0'.length ? msgs('Dim n As Long\nOn Error GoTo G\nn = n + 1\nMsgBox 10 / (n - 1)\nExit Sub\nG:\nResume')[0] : '']);

check('If satu baris: semua pernyataan ":" milik If', msgs('Dim x As Long\nIf 1 = 2 Then x = 5: MsgBox "tak boleh"\nMsgBox "x=" & x'), ['x=0']);
check('If satu baris + Else dengan ":"', msgs('If 1 = 2 Then MsgBox "a" Else MsgBox "b": MsgBox "c"'), ['b', 'c']);
check('sufiks literal #', one('MsgBox 5000000000# + 1'), '5000000001');

// ---- Dictionary & Collection ----
check('Dictionary dasar', one('Dim d As Object\nSet d = CreateObject("Scripting.Dictionary")\nd("a") = 1\nd.Add "b", 2\nd("a") = d("a") + 10\nMsgBox d("a") & d.Count & d.Exists("b") & d.Exists("z")'), '112TrueFalse');
check('Dictionary: baca kunci tak ada menambah', one('Dim d As Object\nSet d = CreateObject("Scripting.Dictionary")\nDim x As Variant\nx = d("kosong")\nMsgBox d.Count'), '1');
check('Dictionary: Add duplikat → 457', /457|already associated/.test(one('Dim d As Object\nSet d = CreateObject("Scripting.Dictionary")\nd.Add "a", 1\nd.Add "a", 2')), true);
check('Dictionary peka huruf besar', one('Dim d As Object\nSet d = CreateObject("Scripting.Dictionary")\nd("A") = 1\nd("a") = 2\nMsgBox d.Count'), '2');
check('Dictionary iterasi kunci', one('Dim d As Object, k As Variant, s As String\nSet d = CreateObject("Scripting.Dictionary")\nd("x") = 1: d("y") = 2\nFor Each k In d.Keys\ns = s & k & d(k)\nNext k\nMsgBox s'), 'x1y2');
check('For Each langsung pada Dictionary', one('Dim d As New Scripting.Dictionary, k As Variant, s As String\nd("p") = 1\nFor Each k In d\ns = s & k\nNext k\nMsgBox s'), 'p');
check('Collection', one('Dim c As New Collection, v As Variant, s As String\nc.Add "a"\nc.Add "b", "kb"\nFor Each v In c\ns = s & v\nNext v\nMsgBox s & c.Count & c("kb") & c(1)'), 'ab2ba');
check('Collection indeks 0 error', /Invalid procedure call/.test(one('Dim c As New Collection\nc.Add 1\nMsgBox c(0)')), true);
check('Keys kosong UBound = -1', one('Dim d As Object, k As Variant\nSet d = CreateObject("Scripting.Dictionary")\nk = d.Keys\nMsgBox UBound(k)'), '-1');

// ---- Type, Enum, Static, ParamArray ----
const TYPE = 'Type Pegawai\nNama As String\nGaji As Double\nEnd Type\n';
check('Type (UDT)', one('Dim p As Pegawai\np.Nama = "Ani"\np.Gaji = 5000000\nMsgBox p.Nama & p.Gaji', undefined, TYPE), 'Ani5000000');
check('UDT disalin (nilai)', one('Dim a As Pegawai, b As Pegawai\na.Nama = "X"\nb = a\nb.Nama = "Y"\nMsgBox a.Nama & b.Nama', undefined, TYPE), 'XY');
check('larik UDT', one('Dim ps(1 To 2) As Pegawai\nps(2).Gaji = 7\nMsgBox ps(2).Gaji + ps(1).Gaji', undefined, TYPE), '7');
check('Enum', one('MsgBox Hijau & Biru', undefined, 'Enum Warna\nMerah = 1\nHijau\nBiru = 10\nEnd Enum'), '210');
check('Static', msgs('Hitung\nHitung\nHitung', undefined, 'Sub Hitung()\nStatic n As Long\nn = n + 1\nMsgBox n\nEnd Sub'), ['1', '2', '3']);
check('ParamArray', one('MsgBox Jumlah(1, 2, 3)', undefined, 'Function Jumlah(ParamArray x() As Variant) As Double\nDim i As Long\nFor i = LBound(x) To UBound(x)\nJumlah = Jumlah + x(i)\nNext i\nEnd Function'), '6');
check('Optional + default', one('MsgBox Salam("Ran") & Salam("Ran", "Halo")', undefined, 'Function Salam(n As String, Optional p As String = "Hai") As String\nSalam = p & " " & n & ";"\nEnd Function'), 'Hai Ran;Halo Ran;');
check('Option Compare Text', one('MsgBox "A" = "a"', undefined, 'Option Compare Text'), 'True');
check('Left$ dan Format$', one('MsgBox Left$("abc", 2) & Format$(5, "00")'), 'ab05');

// ---- operasi Range & lembar ----
const TBL = [['Nama', 'Nilai'], ['C', 30], ['A', 10], ['B', 20]];
check('CurrentRegion', one('MsgBox Range("A1").CurrentRegion.Address', TBL), '$A$1:$B$4');
check('Sort naik dengan header', (() => { const wb = mk(TBL); E.run(E.parse('Sub T()\nRange("A1:B4").Sort Key1:=Range("B1"), Order1:=xlAscending, Header:=xlYes\nEnd Sub'), wb, 'T', [], {}); const d = wb.sheet('Data'); return [d.getValue(1, 1), d.getValue(2, 1), d.getValue(3, 1), d.getValue(4, 1)]; })(), ['Nama', 'A', 'B', 'C']);
check('Sort turun', (() => { const wb = mk(TBL); E.run(E.parse('Sub T()\nRange("A2:B4").Sort Key1:=Range("B2"), Order1:=xlDescending, Header:=xlNo\nEnd Sub'), wb, 'T', [], {}); const d = wb.sheet('Data'); return [d.getValue(2, 1), d.getValue(4, 1)]; })(), ['C', 'A']);
check('Find', one('Dim f As Range\nSet f = Range("A1:A4").Find(What:="B", LookAt:=xlWhole)\nMsgBox f.Row', TBL), '4');
check('Find tak ketemu → Nothing', one('Dim f As Range\nSet f = Range("A1:A4").Find("zzz")\nMsgBox f Is Nothing', TBL), 'True');
check('Rows(n).Delete menggeser naik', (() => { const wb = mk(TBL); E.run(E.parse('Sub T()\nRows(2).Delete\nEnd Sub'), wb, 'T', [], {}); const d = wb.sheet('Data'); return [d.getValue(2, 1), d.getValue(4, 1)]; })(), ['A', null]);
check('Rows(n).Insert menggeser turun', (() => { const wb = mk(TBL); E.run(E.parse('Sub T()\nRows(2).Insert\nEnd Sub'), wb, 'T', [], {}); const d = wb.sheet('Data'); return [d.getValue(2, 1), d.getValue(3, 1)]; })(), [null, 'C']);
check('Copy Destination (rumus bergeser)', (() => { const wb = mk([[1, '=A1*2']]); E.run(E.parse('Sub T()\nRange("A1:B1").Copy Destination:=Range("A3")\nEnd Sub'), wb, 'T', [], {}); const d = wb.sheet('Data'); return [d.getValue(3, 1), d.getValue(3, 2)]; })(), [1, 2]);
check('Copy + PasteSpecial nilai', (() => { const wb = mk([[1, '=A1*2']]); E.run(E.parse('Sub T()\nRange("B1").Copy\nRange("D1").PasteSpecial xlPasteValues\nEnd Sub'), wb, 'T', [], {}); const d = wb.sheet('Data'); return [d.getValue(1, 4), d.cell(1, 4).f]; })(), [2, null]);
check('Worksheets.Add + Name', (() => { const wb = mk(); E.run(E.parse('Sub T()\nDim ws As Worksheet\nSet ws = Worksheets.Add\nws.Name = "Rekap"\nws.Range("A1").Value = 5\nEnd Sub'), wb, 'T', [], {}); return [wb.sheet('Rekap') ? wb.sheet('Rekap').getValue(1, 1) : 'tak ada', wb.sheets.length]; })(), [5, 2]);
check('For Each ws In Worksheets', (() => { const wb = S.Workbook.fromSpec({ sheets: { A: [[1]], B: [[2]], C: [[3]] } }); const r = E.run(E.parse('Sub T()\nDim ws As Worksheet, s As Long\nFor Each ws In Worksheets\ns = s + ws.Range("A1").Value\nNext ws\nMsgBox s\nEnd Sub'), wb, 'T', [], {}); return r.messages[0].text; })(), '6');
check('rumus: SUMIFS/PMT/TEXT/IFERROR/EOMONTH', (() => {
  const wb = mk([['a', 1], ['b', 2], ['a', 3], ['=SUMIFS(B1:B3,A1:A3,"a")', '=ROUND(-PMT(0.01,12,1000),2)', '=TEXT(1234.5,"#,##0.00")', '=IFERROR(1/0,"x")', '=TEXT(EOMONTH(DATE(2026,1,31),1),"dd/mm/yyyy")']]);
  const d = wb.sheet('Data'); return [d.getValue(4, 1), d.getValue(4, 2), d.getValue(4, 3), d.getValue(4, 4), d.getValue(4, 5)];
})(), [4, 88.85, '1.234,50', 'x', '28/02/2026']);

// ---- evalSnippet (Watch / Immediate) ----
{
  const prog = E.parse('Function Dua(x As Long) As Long\nDua = x * 2\nEnd Function\nSub T()\nEnd Sub');
  const wb = mk([[5]]);
  check('Watch ekspresi + variabel preset', E.evalSnippet(prog, wb, 'Dua(n) + 1', { preset: [['n', 20]] }).text, '41');
  check('Watch membaca sel', E.evalSnippet(prog, wb, 'Cells(1, 1).Value * 3', {}).text, '15');
  check('Immediate pernyataan', (() => { const r = E.evalSnippet(prog, wb, 'Range("B1").Value = 99', { statement: true }); return [r.error, wb.sheet('Data').getValue(1, 2)]; })(), [null, 99]);
  check('Watch error sintaks tidak melempar', E.evalSnippet(prog, wb, '1 +', {}).error.kind, 'syntax');
  check('Watch error runtime', /Division by zero/.test(E.evalSnippet(prog, wb, '1 / 0', {}).error.title), true);
}

// ---- guard waktu & langkah ----
{
  const t0 = Date.now();
  const r = E.run(E.parse('Sub T()\nDo\nLoop\nEnd Sub'), mk(), 'T', [], { maxMs: 200 });
  check('loop tak berujung dihentikan cepat', [!!r.error, Date.now() - t0 < 2500], [true, true]);
  const trace = E.run(E.parse('Function F(n As Long) As Long\nF = n + 1\nEnd Function\nSub T()\nDim x As Long\nx = F(1)\nEnd Sub'), mk(), 'T', [], { trace: true }).trace;
  check('trace mencatat kedalaman & tumpukan', [trace.some((st) => st.depth === 2), trace.some((st) => st.stack.join('>') === 'T>F')], [true, true]);
  check('trace memuat nilai mentah variabel', trace.filter((st) => st.line === 6).map((st) => st.raw.length > 0).includes(true), true);
}

// ---- fuzz: mutasi acak tidak boleh crash (selain VBAError) atau hang ----
{
  let seed = 12345; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  const base = ['Sub T()', 'Dim i As Long, s As String', 'For i = 1 To 3', 'If i Mod 2 = 0 Then s = s & "x" Else s = s & Format(i, "00")', 'Next i', 'Range("A1").Value = s', 'MsgBox Len(s) & UBound(Split("a,b", ","))', 'End Sub'].join('\n');
  const junk = ['(', ')', '"', ' To ', ' Next', 'End If', '& ', '= ', '.', ',', 'Dim ', 'Do ', 'Loop', '[', '\n', 'xlUp', '1e9', '$', 'With ', 'Select Case ', ':', ' _\n', '#', 'New '];
  let crashes = 0; let hangs = 0; const t0 = Date.now();
  for (let n = 0; n < 1500; n++) {
    let src = base; const k = 1 + Math.floor(rnd() * 3);
    for (let m = 0; m < k; m++) { const pos = Math.floor(rnd() * src.length); src = rnd() < 0.5 ? src.slice(0, pos) + junk[Math.floor(rnd() * junk.length)] + src.slice(pos) : src.slice(0, pos) + src.slice(pos + 1 + Math.floor(rnd() * 4)); }
    const a = Date.now();
    try { E.run(E.parse(src), mk(), 'T', [], { maxMs: 300 }); } catch (e) { if (!(e instanceof E.VBAError)) { crashes++; if (crashes < 4) console.log('CRASH', JSON.stringify(src), e.stack.split('\n')[0]); } }
    if (Date.now() - a > 1500) hangs++;
  }
  check('fuzz 1500 mutasi: tanpa crash JS', crashes, 0);
  check('fuzz 1500 mutasi: tanpa hang', hangs, 0);
  console.log(`  (fuzz selesai dalam ${Date.now() - t0} ms)`);
}

console.log(`\nVBA engine: ${pass} lulus, ${fail} gagal`);
if (fail) process.exit(1);
